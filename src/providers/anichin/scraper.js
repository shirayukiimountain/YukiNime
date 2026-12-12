import * as cheerio from 'cheerio';
import { ANICHIN_CONFIG } from './config.js';
import { fetchWithProxy } from '../../proxy.js';

const BASE_URL = ANICHIN_CONFIG.baseUrl;
const PROVIDER_ID = ANICHIN_CONFIG.provider;
const USE_PROXY =
  String(process.env.SCRAPER_PROXY_ANICHIN || '').toLowerCase() === '1' ||
  String(process.env.SCRAPER_PROXY_ANICHIN || '').toLowerCase() === 'true';

function cleanText(raw = '') {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveAnichinUrl(raw = '') {
  if (!raw) return null;
  const trimmed = String(raw).replace(/&amp;/g, '&').trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('javascript:')) return null;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  if (trimmed.startsWith('/')) return `${BASE_URL}${trimmed}`;
  return `${BASE_URL}/${trimmed}`;
}

export function cleanAnichinSlug(input = '') {
  return String(input || '')
    .replace(/^https?:\/\/[^/]+/i, '')
    .replace(/^anichin_/, '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/^seri\//i, '')
    .replace(/-(?:episode|ep)-\d+.*$/i, '')
    .replace(/-subtitle-indonesia.*$/i, '')
    .trim();
}

function cleanAnichinTitle(raw = '') {
  return cleanText(raw)
    .replace(/\s+(?:Episode|Ep\.?)\s+\d+.*$/i, '')
    .replace(/\s+Subtitle Indonesia.*$/i, '')
    .trim();
}

export async function fetchAnichinHtml(url, headers = {}) {
  let lastError = null;
  for (let attempt = 0; attempt <= ANICHIN_CONFIG.retryCount; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ANICHIN_CONFIG.requestTimeoutMs);
    try {
      const requestOptions = {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'User-Agent': ANICHIN_CONFIG.userAgent,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
          Referer: headers.Referer || `${BASE_URL}/`,
          ...headers,
        },
        signal: controller.signal,
      };
      const res = await (USE_PROXY
        ? fetchWithProxy(url, requestOptions)
        : fetch(url, requestOptions));
      clearTimeout(timer);
      if (!res.ok) {
        const proxyChallengeRetryable = USE_PROXY && [403, 429].includes(res.status);
        if ((res.status >= 500 || proxyChallengeRetryable) && attempt < ANICHIN_CONFIG.retryCount) {
          await new Promise((r) => setTimeout(r, ANICHIN_CONFIG.retryDelayMs * (attempt + 1)));
          continue;
        }
        return { ok: false, status: res.status, url: res.url || url, html: '' };
      }

      const finalUrl = res.url || url;
      const reqClean = url.replace(/\/+$/, '');
      const resClean = finalUrl.replace(/\/+$/, '');
      if (reqClean !== BASE_URL && resClean === BASE_URL) {
        return { ok: false, status: 404, url: finalUrl, html: '' };
      }

      return { ok: true, status: res.status, url: finalUrl, html: await res.text() };
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < ANICHIN_CONFIG.retryCount) {
        await new Promise((r) => setTimeout(r, ANICHIN_CONFIG.retryDelayMs * (attempt + 1)));
      }
    }
  }
  throw lastError || new Error(`Gagal mengakses ${url}`);
}

function parseEpisodeNumberFromText(text = '') {
  const m =
    String(text).match(/(?:Episode|Ep\.?)\s*(\d+(?:\.\d+)?)/i) ||
    String(text).match(/^(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

function parseArticleCard($, el) {
  const card = $(el);
  const a = card.find('a').first();
  const href = a.attr('href') || '';
  if (!href) return null;

  const fullUrl = resolveAnichinUrl(href);
  const rawPath = href.replace(/^https?:\/\/[^/]+/i, '').replace(/^\/+|\/+$/g, '');
  const slug = cleanAnichinSlug(rawPath);
  if (!slug) return null;

  const rawTitle =
    cleanText(card.find('.tt').clone().children().remove().end().text()) ||
    cleanText(a.attr('title')) ||
    cleanText(card.find('h2').first().text());
  const title = cleanAnichinTitle(rawTitle);
  if (!title) return null;

  const img = card.find('img').first();
  const poster = resolveAnichinUrl(
    img.attr('data-lazy-src') || img.attr('data-src') || img.attr('src') || ''
  );

  const epBadge = cleanText(card.find('.epx').first().text()) || null;
  const epFromHref = rawPath.match(/-(?:episode|ep)-(\d+(?:\.\d+)?)/i)?.[1];
  const epNum =
    parseEpisodeNumberFromText(epBadge) ??
    (epFromHref && Number.isFinite(Number(epFromHref)) ? Number(epFromHref) : null);

  const type = cleanText(card.find('.typez').first().text()) || 'Donghua';
  const quality = cleanText(card.find('.sb').first().text()) || 'Sub';

  const scoreRaw =
    cleanText(card.find('.numscore').first().text()) ||
    cleanText(card.find('.rating').first().text());
  const scoreMatch = scoreRaw.match(/(\d+(?:\.\d+)?)/);
  const rating = scoreMatch ? Number(scoreMatch[1]) : null;

  return {
    provider: PROVIDER_ID,
    anime_id: PROVIDER_ID,
    slug,
    title,
    url: fullUrl,
    anime_url: `${BASE_URL}/${slug}/`,
    poster,
    episode: epBadge,
    episode_number: epNum,
    total_episodes: null,
    rating: Number.isFinite(rating) ? rating : null,
    type,
    quality,
  };
}

function parsePagination($, currentPage = 1) {
  let hasNext = false;
  let hasPrev = currentPage > 1;
  let totalPages = currentPage;

  $('.pagination a, .pagination span, .hpage a').each((_, el) => {
    const node = $(el);
    const txt = cleanText(node.text());
    const cls = node.attr('class') || '';
    const href = node.attr('href') || '';

    if (/next|selanjutnya|»/i.test(txt) || cls.includes('next') || cls.includes('r')) {
      if (href) hasNext = true;
    }
    if (/prev|sebelumnya|«/i.test(txt) || cls.includes('prev') || cls.includes('l')) {
      if (href) hasPrev = true;
    }
    if (/^\d+$/.test(txt)) {
      const n = Number.parseInt(txt, 10);
      if (n > totalPages) totalPages = n;
    }
  });

  if (hasNext && totalPages <= currentPage) {
    totalPages = currentPage + 1;
  }

  return {
    current_page: currentPage,
    total_pages: totalPages,
    has_prev: hasPrev,
    has_next: hasNext,
    prev_page: hasPrev ? Math.max(1, currentPage - 1) : null,
    next_page: hasNext ? currentPage + 1 : null,
  };
}

export async function scrapeAnichinHome() {
  const res = await fetchAnichinHtml(`${BASE_URL}/`);
  if (!res.ok) throw new Error(`Gagal membuka beranda Anichin (HTTP ${res.status})`);

  const $ = cheerio.load(res.html);

  // 1. Hero Slider
  const hero = [];
  const seenHero = new Set();
  $('.swiper-slide, .slide-item').each((_, el) => {
    const slide = $(el);
    const link = slide.find('h2 a, a.watch, a').first();
    const href = link.attr('href') || '';
    const slug = cleanAnichinSlug(href);
    if (!slug || seenHero.has(slug)) return;
    seenHero.add(slug);

    const title = cleanAnichinTitle(
      slide.find('h2 a').first().text() || slide.find('h2').first().text() || link.attr('title')
    );
    if (!title) return;

    const rawDescription = cleanText(
      slide
        .find('.info p')
        .map((__, p) => $(p).text())
        .get()
        .join(' ')
    );
    const description =
      rawDescription
        .replace(/MOHON DENGAN SANGAT[\s\S]*$/i, '')
        .replace(/\s+/g, ' ')
        .trim() || null;

    const styleBg = slide.find('.backdrop').attr('style') || slide.attr('style') || '';
    const bgMatch = styleBg.match(/url\(['"]?([^'")]+)['"]?\)/i);
    const imgSrc =
      bgMatch?.[1] ||
      slide.find('img').first().attr('data-lazy-src') ||
      slide.find('img').first().attr('src') ||
      '';
    const banner = resolveAnichinUrl(imgSrc);

    hero.push({
      provider: PROVIDER_ID,
      anime_id: PROVIDER_ID,
      slug,
      title,
      description,
      url: `${BASE_URL}/${slug}/`,
      banner,
      genres: [],
    });
  });

  // 2. Main boxes: Rilisan Terbaru (ongoing) & Rekomendasi (finished/curated)
  const ongoing = [];
  const finished = [];
  const seenOngoing = new Set();
  const seenFinished = new Set();

  $('.bixbox').each((_, boxEl) => {
    const box = $(boxEl);
    const heading = cleanText(box.find('.releases h2, .releases h3').first().text()).toLowerCase();
    if (!heading) return;

    if (heading.includes('rilisan terbaru') || heading.includes('latest')) {
      box.find('article.bs').each((__, cardEl) => {
        const parsed = parseArticleCard($, cardEl);
        if (parsed && !seenOngoing.has(parsed.slug)) {
          seenOngoing.add(parsed.slug);
          ongoing.push(parsed);
        }
      });
    } else if (heading.includes('rekomendasi') || heading.includes('recommendation')) {
      box.find('article.bs').each((__, cardEl) => {
        const parsed = parseArticleCard($, cardEl);
        if (parsed && !seenFinished.has(parsed.slug)) {
          seenFinished.add(parsed.slug);
          finished.push(parsed);
        }
      });
    }
  });

  // 3. Sidebar: Donghua Paling Populer (top_season) & Movie Baru (movies)
  const topSeason = [];
  const seenTop = new Set();
  $('.wpop-weekly li, .wpop-monthly li').each((_, liEl) => {
    if (topSeason.length >= 5) return;
    const li = $(liEl);
    const a = li.find('h4 a, a.series').first();
    const href = a.attr('href') || '';
    const slug = cleanAnichinSlug(href);
    if (!slug || seenTop.has(slug)) return;
    seenTop.add(slug);

    const title = cleanAnichinTitle(li.find('h4 a').first().text() || a.attr('title'));
    if (!title) return;

    const img = li.find('img').first();
    const poster = resolveAnichinUrl(
      img.attr('data-lazy-src') || img.attr('data-src') || img.attr('src') || ''
    );
    const ratingMatch = cleanText(li.find('.numscore, .rating').text()).match(/(\d+(?:\.\d+)?)/);
    const rating = ratingMatch ? Number(ratingMatch[1]) : null;

    topSeason.push({
      provider: PROVIDER_ID,
      rank: topSeason.length + 1,
      anime_id: PROVIDER_ID,
      slug,
      title,
      url: `${BASE_URL}/${slug}/`,
      rating: Number.isFinite(rating) ? rating : null,
      poster,
    });
  });

  const movies = [];
  const seenMovies = new Set();
  $('#sidebar .section').each((_, secEl) => {
    const sec = $(secEl);
    const heading = cleanText(sec.find('h3').first().text()).toLowerCase();
    if (!heading.includes('movie')) return;

    sec.find('li').each((__, liEl) => {
      const li = $(liEl);
      const a = li.find('h4 a, a.series').first();
      const href = a.attr('href') || '';
      const slug = cleanAnichinSlug(href);
      if (!slug || seenMovies.has(slug)) return;
      seenMovies.add(slug);

      const title = cleanAnichinTitle(li.find('h4 a').first().text() || a.attr('title'));
      if (!title) return;

      const img = li.find('img').first();
      const poster = resolveAnichinUrl(
        img.attr('data-lazy-src') || img.attr('data-src') || img.attr('src') || ''
      );
      const ratingMatch = cleanText(li.find('.numscore, .rating').text()).match(/(\d+(?:\.\d+)?)/);

      movies.push({
        provider: PROVIDER_ID,
        anime_id: PROVIDER_ID,
        slug,
        title,
        url: `${BASE_URL}/${slug}/`,
        anime_url: `${BASE_URL}/${slug}/`,
        poster,
        episode: null,
        episode_number: null,
        total_episodes: null,
        rating: ratingMatch ? Number(ratingMatch[1]) : null,
        type: 'Movie',
        quality: 'Sub',
      });
    });
  });

  return {
    author: ANICHIN_CONFIG.author,
    credit: ANICHIN_CONFIG.credit,
    provider: PROVIDER_ID,
    source: ANICHIN_CONFIG.source,
    scraped_at: new Date().toISOString(),
    meta: {
      page_url: `${BASE_URL}/`,
      section: 'all',
    },
    data: {
      hero: hero.slice(0, 6),
      ongoing,
      finished,
      movies,
      top_season: topSeason,
      section_links: {
        ongoing: `${BASE_URL}/anime/?status=ongoing&order=update`,
        finished: `${BASE_URL}/anime/?status=completed&order=update`,
        movies: `${BASE_URL}/anime/?type=movie&order=update`,
      },
    },
  };
}

const CATALOG_HEADING = {
  ongoing: 'Ongoing',
  finished: 'Tamat',
  movie: 'Movie',
  donghua: 'Donghua',
  upcoming: 'Segera Tayang',
  all: 'Semua',
};

export async function scrapeAnichinCatalog({ kind = 'ongoing', orderBy = 'updated', page = 1 } = {}) {
  const safePage = Math.max(1, Number.parseInt(String(page || 1), 10) || 1);
  const mappedOrder = ANICHIN_CONFIG.orderMap[orderBy] || 'update';
  const params = new URLSearchParams();

  if (kind === 'ongoing') params.set('status', 'ongoing');
  else if (kind === 'finished') params.set('status', 'completed');
  else if (kind === 'upcoming') params.set('status', 'upcoming');
  else if (kind === 'movie') params.set('type', 'movie');
  else if (kind === 'donghua') params.set('type', 'donghua');

  params.set('order', mappedOrder);
  if (safePage > 1) params.set('page', String(safePage));

  const targetUrl = `${BASE_URL}/anime/?${params.toString()}`;
  const res = await fetchAnichinHtml(targetUrl);
  if (!res.ok) throw new Error(`Gagal membuka katalog Anichin (HTTP ${res.status})`);

  const $ = cheerio.load(res.html);
  const items = [];
  const seen = new Set();

  $('.listupd article.bs, article.bs').each((_, el) => {
    const parsed = parseArticleCard($, el);
    if (parsed && !seen.has(parsed.slug)) {
      seen.add(parsed.slug);
      items.push(parsed);
    }
  });

  const pagination = parsePagination($, safePage);

  return {
    author: ANICHIN_CONFIG.author,
    credit: ANICHIN_CONFIG.credit,
    provider: PROVIDER_ID,
    source: ANICHIN_CONFIG.source,
    scraped_at: new Date().toISOString(),
    request: {
      kind,
      order_by: orderBy,
      page: safePage,
    },
    meta: {
      page_url: res.url,
      heading: CATALOG_HEADING[kind] || 'Katalog Anichin',
    },
    pagination,
    data: items,
  };
}

export async function scrapeAnichinSearch({ query = '', orderBy = 'latest', page = 1 } = {}) {
  const q = cleanText(query);
  const safePage = Math.max(1, Number.parseInt(String(page || 1), 10) || 1);
  if (!q) {
    return {
      author: ANICHIN_CONFIG.author,
      provider: PROVIDER_ID,
      source: ANICHIN_CONFIG.source,
      scraped_at: new Date().toISOString(),
      request: { query: '', order_by: orderBy, page: 1 },
      meta: { page_url: `${BASE_URL}/`, heading: 'Pencarian Anichin' },
      pagination: {
        current_page: 1,
        total_pages: 1,
        has_prev: false,
        has_next: false,
        prev_page: null,
        next_page: null,
      },
      data: [],
    };
  }

  const targetUrl =
    safePage > 1
      ? `${BASE_URL}/page/${safePage}/?s=${encodeURIComponent(q)}`
      : `${BASE_URL}/?s=${encodeURIComponent(q)}`;

  const res = await fetchAnichinHtml(targetUrl);
  if (!res.ok && res.status !== 404) {
    throw new Error(`Gagal mencari di Anichin (HTTP ${res.status})`);
  }

  const $ = cheerio.load(res.html || '');
  const items = [];
  const seen = new Set();

  $('.listupd article.bs, article.bs').each((_, el) => {
    const parsed = parseArticleCard($, el);
    if (parsed && !seen.has(parsed.slug)) {
      seen.add(parsed.slug);
      items.push(parsed);
    }
  });

  if (orderBy === 'ascending') items.sort((a, b) => a.title.localeCompare(b.title));
  else if (orderBy === 'descending') items.sort((a, b) => b.title.localeCompare(a.title));

  return {
    author: ANICHIN_CONFIG.author,
    credit: ANICHIN_CONFIG.credit,
    provider: PROVIDER_ID,
    source: ANICHIN_CONFIG.source,
    scraped_at: new Date().toISOString(),
    request: { query: q, order_by: orderBy, page: safePage },
    meta: { page_url: res.url, heading: `Hasil Pencarian: ${q}` },
    pagination: parsePagination($, safePage),
    data: items,
  };
}

export async function scrapeAnichinGenres() {
  const res = await fetchAnichinHtml(`${BASE_URL}/genres/`);
  if (!res.ok) throw new Error(`Gagal memuat daftar genre Anichin (HTTP ${res.status})`);

  const $ = cheerio.load(res.html);
  const genres = [];
  const seen = new Set();

  $('ul.genre li a, .taxindex li a').each((_, aEl) => {
    const a = $(aEl);
    const href = a.attr('href') || '';
    const fullUrl = resolveAnichinUrl(href);
    if (!fullUrl || !fullUrl.includes('/genres/')) return;

    const slug = new URL(fullUrl).pathname.split('/').filter(Boolean).pop();
    if (!slug || seen.has(slug)) return;
    seen.add(slug);

    const countSpan = a.find('span, i').last().text();
    const countNum = /^\d+$/.test(cleanText(countSpan)) ? Number.parseInt(cleanText(countSpan), 10) : null;
    const rawName = cleanText(a.clone().children().remove().end().text()) || cleanText(a.text());
    const name = rawName.replace(/\s+\d+$/, '').trim();
    if (!name) return;

    genres.push({
      name,
      slug,
      count: countNum,
      url: fullUrl,
    });
  });

  return {
    author: ANICHIN_CONFIG.author,
    credit: ANICHIN_CONFIG.credit,
    provider: PROVIDER_ID,
    source: ANICHIN_CONFIG.source,
    scraped_at: new Date().toISOString(),
    meta: {
      page_url: `${BASE_URL}/genres/`,
      total_genres: genres.length,
    },
    data: genres,
  };
}

export async function scrapeAnichinByGenre({ slug, orderBy = 'updated', page = 1 } = {}) {
  const cleanGenre = String(slug || '')
    .replace(/^\/+|\/+$/g, '')
    .trim();
  const safePage = Math.max(1, Number.parseInt(String(page || 1), 10) || 1);
  const mappedOrder = ANICHIN_CONFIG.orderMap[orderBy] || 'update';

  const params = new URLSearchParams();
  params.append('genre[]', cleanGenre);
  params.set('order', mappedOrder);
  if (safePage > 1) params.set('page', String(safePage));

  let res = await fetchAnichinHtml(`${BASE_URL}/anime/?${params.toString()}`);
  let $ = cheerio.load(res.html || '');
  let cards = $('.listupd article.bs, article.bs');

  if (!res.ok || cards.length === 0) {
    const fallbackUrl =
      safePage > 1
        ? `${BASE_URL}/genres/${encodeURIComponent(cleanGenre)}/page/${safePage}/`
        : `${BASE_URL}/genres/${encodeURIComponent(cleanGenre)}/`;
    res = await fetchAnichinHtml(fallbackUrl);
    $ = cheerio.load(res.html || '');
    cards = $('.listupd article.bs, article.bs');
  }

  const items = [];
  const seen = new Set();
  cards.each((_, el) => {
    const parsed = parseArticleCard($, el);
    if (parsed && !seen.has(parsed.slug)) {
      seen.add(parsed.slug);
      items.push(parsed);
    }
  });

  const label = cleanGenre
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    author: ANICHIN_CONFIG.author,
    credit: ANICHIN_CONFIG.credit,
    provider: PROVIDER_ID,
    source: ANICHIN_CONFIG.source,
    scraped_at: new Date().toISOString(),
    request: { slug: cleanGenre, order_by: orderBy, page: safePage },
    meta: { page_url: res.url, heading: `Genre: ${label}` },
    pagination: parsePagination($, safePage),
    data: items,
  };
}

export async function scrapeAnichinSchedule({ day = 'all', page = 1 } = {}) {
  const res = await fetchAnichinHtml(`${BASE_URL}/schedule/`);
  if (!res.ok) throw new Error(`Gagal membuka jadwal rilis Anichin (HTTP ${res.status})`);

  const $ = cheerio.load(res.html);
  const targetDay = String(day || 'all').toLowerCase();
  const items = [];
  const seen = new Set();

  $('.bixbox.schedulepage').each((_, boxEl) => {
    const box = $(boxEl);
    const rawHeading = cleanText(box.find('.releases h3, .releases h2').first().text());
    const dayKey = ANICHIN_CONFIG.dayHeadingMap[rawHeading.toLowerCase()] || null;
    if (!dayKey) return;
    if (targetDay !== 'all' && targetDay !== 'random' && dayKey !== targetDay) return;

    box.find('.bs').each((__, cardEl) => {
      const card = $(cardEl);
      const a = card.find('a').first();
      const href = a.attr('href') || '';
      const slug = cleanAnichinSlug(href);
      if (!slug || seen.has(`${dayKey}:${slug}`)) return;
      seen.add(`${dayKey}:${slug}`);

      const title = cleanAnichinTitle(
        card.find('.tt').first().text() || a.attr('title')
      );
      if (!title) return;

      const img = card.find('img').first();
      const poster = resolveAnichinUrl(
        img.attr('data-lazy-src') || img.attr('data-src') || img.attr('src') || ''
      );
      const timeText = cleanText(card.find('.bt .epx').first().text());
      const epRaw = cleanText(card.find('.bt .sb').first().text());
      const epNum = /^\d+$/.test(epRaw) ? Number.parseInt(epRaw, 10) : null;

      const badgeParts = [];
      if (epNum !== null) badgeParts.push(`Ep ${epNum}`);
      if (timeText) badgeParts.push(timeText);

      items.push({
        provider: PROVIDER_ID,
        anime_id: PROVIDER_ID,
        slug,
        title,
        url: `${BASE_URL}/${slug}/`,
        anime_url: `${BASE_URL}/${slug}/`,
        poster,
        episode: badgeParts.join(' · ') || null,
        episode_number: epNum,
        total_episodes: null,
        rating: null,
        type: 'Donghua',
        quality: rawHeading,
      });
    });
  });

  return {
    author: ANICHIN_CONFIG.author,
    credit: ANICHIN_CONFIG.credit,
    provider: PROVIDER_ID,
    source: ANICHIN_CONFIG.source,
    scraped_at: new Date().toISOString(),
    request: { day: targetDay, page: 1 },
    meta: { page_url: `${BASE_URL}/schedule/`, heading: 'Jadwal Rilis Anichin' },
    pagination: {
      current_page: 1,
      total_pages: 1,
      has_prev: false,
      has_next: false,
      prev_page: null,
      next_page: null,
    },
    data: items,
  };
}

export async function scrapeAnichinDetail({ slug: slugInput } = {}) {
  const slug = cleanAnichinSlug(slugInput);
  if (!slug) throw new Error('Slug donghua Anichin wajib diisi.');

  let res = await fetchAnichinHtml(`${BASE_URL}/${slug}/`);
  if (!res.ok) {
    res = await fetchAnichinHtml(`${BASE_URL}/seri/${slug}/`);
  }
  if (!res.ok) throw new Error(`Detail donghua Anichin tidak ditemukan: ${slug}`);

  const $ = cheerio.load(res.html);

  const title =
    cleanText($('h1.entry-title').first().text()) ||
    cleanText($('h1').first().text()) ||
    slug.replace(/-/g, ' ');

  const altRaw = cleanText($('.alter').first().text());
  const altTitles = altRaw
    ? altRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const posterEl = $('.thumb img').first();
  const poster = resolveAnichinUrl(
    posterEl.attr('data-lazy-src') || posterEl.attr('data-src') || posterEl.attr('src') || ''
  );

  const ratingText = cleanText($('.rating strong').first().text());
  const scoreMatch = ratingText.match(/(\d+(?:\.\d+)?)/);
  const score = scoreMatch ? Number(scoreMatch[1]) : null;

  const synopsisParts = $('.entry-content p')
    .map((_, p) => cleanText($(p).text()))
    .get()
    .filter((t) => t && !/sinopsis\s*:?$/i.test(t));
  const synopsis =
    synopsisParts.join('\n\n') || cleanText($('.entry-content').first().text()) || null;

  // Parse rich metadata from .spe span
  const metaMap = {};
  const studios = [];
  $('.spe span').each((_, sp) => {
    const node = $(sp);
    const raw = cleanText(node.text());
    const idx = raw.indexOf(':');
    if (idx === -1) return;
    const key = raw.slice(0, idx).trim().toLowerCase();
    const val = raw.slice(idx + 1).trim();
    if (!val || val === '?') return;
    metaMap[key] = val;

    if (key === 'studio') {
      const links = node.find('a');
      if (links.length > 0) {
        links.each((__, aEl) => {
          const name = cleanText($(aEl).text());
          const url = resolveAnichinUrl($(aEl).attr('href'));
          if (name) studios.push({ name, slug: name.toLowerCase().replace(/\s+/g, '-'), url });
        });
      } else {
        studios.push({ name: val, slug: val.toLowerCase().replace(/\s+/g, '-'), url: null });
      }
    }
  });

  const genres = [];
  const seenGenres = new Set();
  $('.genxed a').each((_, aEl) => {
    const a = $(aEl);
    const name = cleanText(a.text());
    const url = resolveAnichinUrl(a.attr('href'));
    const gSlug = url ? new URL(url).pathname.split('/').filter(Boolean).pop() : null;
    if (name && gSlug && !seenGenres.has(gSlug)) {
      seenGenres.add(gSlug);
      genres.push({ name, slug: gSlug, url });
    }
  });

  // Parse episode list from .eplister
  const episodes = [];
  const seenEp = new Set();

  $('.eplister ul li').each((_, liEl) => {
    const li = $(liEl);
    const a = li.find('a').first();
    const href = a.attr('href') || '';
    if (!href) return;

    const fullUrl = resolveAnichinUrl(href);
    const epSlug = href
      .replace(/^https?:\/\/[^/]+/i, '')
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .pop();
    if (!epSlug || seenEp.has(epSlug)) return;
    seenEp.add(epSlug);

    const numText = cleanText(li.find('.epl-num').text());
    const titleText = cleanText(li.find('.epl-title').text());
    const dateText = cleanText(li.find('.epl-date').text()) || null;

    const fromSlug = epSlug.match(/-(?:episode|ep)-(\d+(?:\.\d+)?)/i)?.[1];
    const fromTitle = titleText.match(/(?:Episode|Ep\.?)\s*(\d+(?:\.\d+)?)/i)?.[1];
    const fromNum = numText.match(/(\d+(?:\.\d+)?)/)?.[1];
    const epNum = Number(fromNum || fromSlug || fromTitle || episodes.length + 1);

    episodes.push({
      episode_number: Number.isFinite(epNum) ? epNum : episodes.length + 1,
      label: `Ep ${Number.isFinite(epNum) ? epNum : episodes.length + 1}`,
      title: titleText || `Episode ${epNum}`,
      ep_slug: epSlug,
      release_date: dateText,
      url: fullUrl,
    });
  });

  // Deduplicate by episode_number and sort ascending
  const byNumber = new Map();
  for (const ep of episodes) {
    if (!byNumber.has(ep.episode_number)) {
      byNumber.set(ep.episode_number, ep);
    }
  }
  const sortedEpisodes = [...byNumber.values()].sort(
    (a, b) => a.episode_number - b.episode_number
  );

  return {
    author: ANICHIN_CONFIG.author,
    credit: ANICHIN_CONFIG.credit,
    provider: PROVIDER_ID,
    source: ANICHIN_CONFIG.source,
    scraped_at: new Date().toISOString(),
    meta: { page_url: res.url },
    data: {
      provider: PROVIDER_ID,
      anime_id: PROVIDER_ID,
      slug,
      title,
      alt_titles: altTitles,
      url: res.url,
      poster,
      score: Number.isFinite(score) ? score : null,
      synopsis,
      type: metaMap.tipe || metaMap.type || 'Donghua',
      status: metaMap.status || null,
      total_episodes: metaMap.episode || metaMap.episodes || String(sortedEpisodes.length || ''),
      aired: metaMap['tanggal rilis'] || metaMap.released || null,
      season: metaMap.season || null,
      duration: metaMap.durasi || metaMap.duration || null,
      quality: 'Sub Indo',
      country: metaMap.negara || metaMap.country || 'China',
      source_material: metaMap.network || metaMap.producers || null,
      demographic: null,
      members: null,
      age_rating: null,
      credit: metaMap.subber || metaMap['diposting oleh'] || null,
      genres,
      themes: [],
      studios,
      episode_range: {
        first: sortedEpisodes[0]?.episode_number ?? null,
        latest: sortedEpisodes[sortedEpisodes.length - 1]?.episode_number ?? null,
      },
      episodes: sortedEpisodes,
    },
  };
}

export function classifyAnichinMirror(label = '', src = '') {
  const lowerSrc = String(src).toLowerCase();
  const lowerLabel = String(label).toLowerCase();

  if (lowerSrc.includes('ok.ru') || lowerSrc.includes('odnoklassniki') || lowerLabel.includes('okru')) {
    return { id: 'okru', label: 'OK.ru (Direct MP4/HLS)', extractable: true };
  }
  if (lowerSrc.includes('vidhide') || lowerSrc.includes('minochinos') || lowerLabel.includes('vidhide')) {
    return { id: 'vidhide', label: 'VidHide (HLS)', extractable: true };
  }
  if (
    lowerSrc.includes('rubyvidhub') ||
    lowerSrc.includes('rubystm') ||
    lowerSrc.includes('streamruby') ||
    lowerSrc.includes('nuvorel') ||
    lowerLabel.includes('streamruby')
  ) {
    return { id: 'streamruby', label: 'StreamRuby (HLS)', extractable: true };
  }
  if (lowerSrc.includes('rumble.com') || lowerLabel.includes('rumble')) {
    return { id: 'rumble', label: 'Rumble (HLS/Embed)', extractable: true };
  }
  if (lowerSrc.includes('dailymotion') || lowerLabel.includes('dailymotion')) {
    return { id: 'dailymotion', label: 'Dailymotion (Embed)', extractable: false };
  }
  if (lowerSrc.includes('odysee.com') || lowerLabel.includes('odysee')) {
    return { id: 'odysee', label: 'Odysee (Embed)', extractable: false };
  }
  if (lowerSrc.includes('d.tube') || lowerLabel.includes('d-tube')) {
    return { id: 'dtube', label: 'D-Tube (Embed)', extractable: false };
  }
  return {
    id:
      lowerLabel
        .replace(/\[[^\]]*\]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'mirror',
    label: `${cleanText(label.replace(/\[ADS\]/gi, '')) || 'Mirror'} (Embed)`,
    extractable: false,
  };
}

export function extractAnichinMirrors(html = '') {
  const $ = cheerio.load(html);
  const mirrors = [];
  const seenSrc = new Set();

  function addMirror(rawLabel, rawSrc) {
    const src = String(rawSrc || '').trim();
    if (!src || seenSrc.has(src)) return;
    seenSrc.add(src);
    const meta = classifyAnichinMirror(rawLabel, src);
    mirrors.push({
      id: meta.id,
      label: meta.label,
      rawLabel: cleanText(rawLabel) || meta.label,
      src,
      extractable: meta.extractable,
    });
  }

  $('select.mirror option').each((_, opt) => {
    const val = ($(opt).attr('value') || '').trim();
    const label = cleanText($(opt).text());
    if (!val) return;
    let decoded = val;
    try {
      decoded = Buffer.from(val, 'base64').toString('utf8');
    } catch {
      decoded = val;
    }
    const srcMatch = decoded.match(/(?:src|href)=["']?([^"' >]+)["']?/i);
    if (srcMatch?.[1]) {
      addMirror(label, srcMatch[1]);
    }
  });

  $('#embed_holder iframe, .player-embed iframe, iframe').each((_, el) => {
    const src =
      $(el).attr('data-litespeed-src') || $(el).attr('data-src') || $(el).attr('src') || '';
    if (src && /^https?:\/\//i.test(src)) {
      addMirror('', src);
    }
  });

  // Sort extractable (OK.ru first) before embed-only mirrors
  const priority = { okru: 1, vidhide: 2, streamruby: 3, rumble: 4 };
  mirrors.sort((a, b) => (priority[a.id] || 50) - (priority[b.id] || 50));

  return mirrors;
}

export async function resolveAnichinEpisodeSlug(seriesSlug, episodeNumber) {
  const slug = cleanAnichinSlug(seriesSlug);
  const targetNum = Number(episodeNumber);
  try {
    const detail = await scrapeAnichinDetail({ slug });
    const match =
      detail.data.episodes.find((e) => Number(e.episode_number) === targetNum) ||
      detail.data.episodes[detail.data.episodes.length - 1] ||
      detail.data.episodes[0];
    if (match?.ep_slug) {
      return { epSlug: match.ep_slug, detail: detail.data };
    }
  } catch {
    // fallback to canonical slug pattern
  }

  const padded = targetNum < 10 && Number.isInteger(targetNum) ? `0${targetNum}` : String(episodeNumber);
  return {
    epSlug: `${slug}-episode-${padded}-subtitle-indonesia`,
    detail: null,
  };
}

export async function scrapeAnichinEpisode({ slug: slugInput, episode } = {}) {
  const slug = cleanAnichinSlug(slugInput);
  const epNum = Number(episode);
  const { epSlug, detail } = await resolveAnichinEpisodeSlug(slug, epNum);

  let watchUrl = `${BASE_URL}/${epSlug}/`;
  let res = await fetchAnichinHtml(watchUrl);
  if (!res.ok) {
    const altSlug = `${slug}-episode-${episode}-subtitle-indonesia`;
    if (altSlug !== epSlug) {
      watchUrl = `${BASE_URL}/${altSlug}/`;
      res = await fetchAnichinHtml(watchUrl);
    }
  }
  if (!res.ok) {
    throw new Error(`Halaman episode Anichin tidak ditemukan: ${epSlug} (HTTP ${res.status})`);
  }

  const $ = cheerio.load(res.html);
  const title =
    cleanText($('h1.entry-title').first().text()) ||
    `${detail?.title || slug} Episode ${episode}`;

  const mirrors = extractAnichinMirrors(res.html);
  const seenServerId = new Set();
  const servers = [];
  for (const m of mirrors) {
    let id = m.id;
    let suffix = 2;
    while (seenServerId.has(id)) {
      id = `${m.id}-${suffix}`;
      suffix += 1;
    }
    seenServerId.add(id);
    servers.push({
      id,
      label: m.label,
      selected: servers.length === 0,
    });
  }

  const episodes = detail?.episodes || [];
  const currentIdx = episodes.findIndex((e) => Number(e.episode_number) === epNum);
  const prevEpisode = currentIdx > 0 ? episodes[currentIdx - 1] : null;
  const nextEpisode =
    currentIdx >= 0 && currentIdx < episodes.length - 1 ? episodes[currentIdx + 1] : null;

  return {
    author: ANICHIN_CONFIG.author,
    credit: ANICHIN_CONFIG.credit,
    provider: PROVIDER_ID,
    source: ANICHIN_CONFIG.source,
    scraped_at: new Date().toISOString(),
    meta: { page_url: res.url, ep_slug: epSlug },
    data: {
      provider: PROVIDER_ID,
      anime_id: PROVIDER_ID,
      slug,
      episode_number: Number.isFinite(epNum) ? epNum : episode,
      title,
      url: res.url,
      anime_url: `${BASE_URL}/${slug}/`,
      servers,
      direct_sources: [],
      stream_gated: false,
      stream_note: null,
      prev_episode: prevEpisode,
      next_episode: nextEpisode,
      episodes,
    },
  };
}
