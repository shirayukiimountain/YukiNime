import * as cheerio from 'cheerio';
import { CONFIG } from '../config.js';
import { resolveUrl, parseAnimePathInfo } from '../http.js';

function cleanText(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
}

const INFO_KEY_MAP = {
  tipe: 'type',
  episode: 'total_episodes',
  status: 'status',
  tayang: 'aired',
  musim: 'season',
  durasi: 'duration',
  kualitas: 'quality',
  negara: 'country',
  adaptasi: 'source',
  genre: 'genres',
  eksplisit: 'explicit',
  demografis: 'demographic',
  tema: 'themes',
  studio: 'studios',
  skor: 'score',
  peminat: 'members',
  rating: 'age_rating',
  kredit: 'credit',
};

function parseEpisodePopover(popoverHtml, baseUrl) {
  if (!popoverHtml) {
    return {
      first_episode: null,
      latest_episode: null,
      episodes: [],
      next_page_url: null,
      prev_page_url: null,
    };
  }

  const $ep = cheerio.load(popoverHtml);
  let firstEpisode = null;
  let latestEpisode = null;
  let nextPageUrl = null;
  let prevPageUrl = null;
  const episodes = [];
  const seen = new Set();

  $ep('a').each((_, aEl) => {
    const a = $ep(aEl);
    const text = cleanText(a.text());
    const href = a.attr('href');
    const url = resolveUrl(href, baseUrl);
    if (!url) return;

    if (!text && url.includes('page=')) {
      const iconCls = a.find('i').attr('class') || '';
      if (iconCls.includes('left') || iconCls.includes('backward')) {
        prevPageUrl = url;
      } else {
        nextPageUrl = url;
      }
      return;
    }

    const pathInfo = parseAnimePathInfo(url);
    if (/\(Terlama\)/i.test(text)) {
      firstEpisode = pathInfo.episode_number;
      return;
    }
    if (/\(Terbaru\)/i.test(text)) {
      latestEpisode = pathInfo.episode_number;
      return;
    }

    if (pathInfo.episode_number !== null && !seen.has(pathInfo.episode_number)) {
      seen.add(pathInfo.episode_number);
      episodes.push({
        episode_number: pathInfo.episode_number,
        label: text || `Ep ${pathInfo.episode_number}`,
        url,
      });
    }
  });

  return {
    first_episode: firstEpisode ?? (episodes[0]?.episode_number ?? null),
    latest_episode: latestEpisode ?? (episodes[episodes.length - 1]?.episode_number ?? null),
    episodes,
    next_page_url: nextPageUrl,
    prev_page_url: prevPageUrl,
  };
}

export function parseAnimeDetailPage(html, pageUrl = CONFIG.baseUrl) {
  const $ = cheerio.load(html);
  const pathInfo = parseAnimePathInfo(pageUrl);

  const title = cleanText($('.anime__details__title h3').first().text()) || null;
  const altTitleRaw = cleanText($('.anime__details__title span').first().text());
  const altTitles = altTitleRaw
    ? altTitleRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const poster = resolveUrl($('.anime__details__pic').first().attr('data-setbg'), pageUrl);
  const scoreBadge = cleanText($('.anime__details__pic .ep').first().text());
  const scoreFromBadge = /^\d+(?:\.\d+)?$/.test(scoreBadge) ? Number(scoreBadge) : null;

  const synopsis = cleanText($('#synopsisField').text()) || null;

  const details = {};
  const genres = [];
  const themes = [];
  const studios = [];

  $('.anime__details__widget ul li').each((_, liEl) => {
    const li = $(liEl);
    const labelRaw = cleanText(li.find('span').first().text()).replace(/:$/, '').toLowerCase();
    const key = INFO_KEY_MAP[labelRaw];
    if (!key) return;

    const valNode = li.find('.col-9').first();
    const valText = cleanText(valNode.text());

    if (key === 'genres' || key === 'themes' || key === 'studios') {
      const list = [];
      valNode.find('a').each((__, aEl) => {
        const a = $(aEl);
        const name = cleanText(a.text()).replace(/,$/, '').trim();
        const url = resolveUrl(a.attr('href'), pageUrl);
        const slug = url ? new URL(url).pathname.split('/').filter(Boolean).pop() : null;
        if (name && name !== '?') list.push({ name, slug, url });
      });
      if (key === 'genres') genres.push(...list);
      if (key === 'themes') themes.push(...list);
      if (key === 'studios') studios.push(...list);
      details[key] = list.map((x) => x.name);
      return;
    }

    details[key] = valText && valText !== '?' ? valText : null;
  });

  const scoreNum =
    scoreFromBadge ??
    (details.score && /^\d+(?:\.\d+)?$/.test(details.score) ? Number(details.score) : null);

  const epMeta = parseEpisodePopover($('#episodeLists').attr('data-content'), pageUrl);

  // Build full episode index when range 1..N is known
  const fullEpisodeList = [];
  if (
    Number.isInteger(epMeta.first_episode) &&
    Number.isInteger(epMeta.latest_episode) &&
    epMeta.latest_episode >= epMeta.first_episode &&
    epMeta.latest_episode - epMeta.first_episode <= 2000 &&
    pathInfo.anime_id &&
    pathInfo.slug
  ) {
    for (let ep = epMeta.first_episode; ep <= epMeta.latest_episode; ep += 1) {
      fullEpisodeList.push({
        episode_number: ep,
        label: `Ep ${ep}`,
        url: `${CONFIG.baseUrl}/anime/${pathInfo.anime_id}/${pathInfo.slug}/episode/${ep}`,
      });
    }
  }

  return {
    anime_id: pathInfo.anime_id,
    slug: pathInfo.slug,
    title,
    alt_titles: altTitles,
    url: pathInfo.anime_url || pageUrl,
    poster,
    score: scoreNum,
    synopsis,
    type: details.type || null,
    status: details.status || null,
    total_episodes: details.total_episodes || null,
    aired: details.aired || null,
    season: details.season || null,
    duration: details.duration || null,
    quality: details.quality || null,
    country: details.country || null,
    source_material: details.source || null,
    demographic: details.demographic || null,
    members: details.members || null,
    age_rating: details.age_rating || null,
    credit: details.credit || null,
    genres,
    themes,
    studios,
    episode_range: {
      first: epMeta.first_episode,
      latest: epMeta.latest_episode,
    },
    episodes: fullEpisodeList.length > 0 ? fullEpisodeList : epMeta.episodes,
  };
}

export function parseEpisodePage(html, pageUrl = CONFIG.baseUrl) {
  const $ = cheerio.load(html);
  const pathInfo = parseAnimePathInfo(pageUrl);

  const title = cleanText($('#episodeTitle').first().text()) || cleanText($('title').text());
  const servers = $('#changeServer option')
    .map((_, opt) => ({
      id: $(opt).attr('value') || null,
      label: cleanText($(opt).text()),
      selected: $(opt).attr('selected') !== undefined,
    }))
    .get()
    .filter((s) => s.id);

  const episodes = [];
  const seen = new Set();
  $('.anime__details__episodes a.ep-button').each((_, aEl) => {
    const a = $(aEl);
    const label = cleanText(a.text());
    const url = resolveUrl(a.attr('href'), pageUrl);
    const info = parseAnimePathInfo(url);
    if (info.episode_number !== null && !seen.has(info.episode_number)) {
      seen.add(info.episode_number);
      episodes.push({
        episode_number: info.episode_number,
        label: label || `Ep ${info.episode_number}`,
        url,
      });
    }
  });

  // Also grab direct video sources if ever rendered directly in HTML
  const directSources = $('video#player source')
    .map((_, s) => ({
      url: resolveUrl($(s).attr('src'), pageUrl),
      size: $(s).attr('size') || null,
      type: $(s).attr('type') || null,
    }))
    .get()
    .filter((s) => s.url);

  const currentIdx = episodes.findIndex((e) => e.episode_number === pathInfo.episode_number);
  const prevEpisode = currentIdx > 0 ? episodes[currentIdx - 1] : null;
  const nextEpisode =
    currentIdx >= 0 && currentIdx < episodes.length - 1 ? episodes[currentIdx + 1] : null;

  return {
    anime_id: pathInfo.anime_id,
    slug: pathInfo.slug,
    episode_number: pathInfo.episode_number,
    title,
    url: pageUrl,
    anime_url: pathInfo.anime_url,
    servers,
    direct_sources: directSources,
    stream_gated: directSources.length === 0,
    stream_note:
      directSources.length === 0
        ? 'Direct video stream & download links on Kuramanime are gated by client-side fingerprinting (leviathan.js / fpjs.min.js) and are not bypassed.'
        : null,
    prev_episode: prevEpisode,
    next_episode: nextEpisode,
    episodes,
  };
}
