import * as cheerio from 'cheerio';
import { CONFIG } from '../config.js';
import { resolveUrl, parseAnimePathInfo } from '../http.js';

function cleanText(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseEpisodeBadge(raw) {
  const text = cleanText(raw);
  if (!text) return { episode: null, episode_number: null, total_episodes: null, rating: null };

  const epMatch = text.match(/Ep\s*(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+|\?))?/i);
  if (epMatch) {
    const epNum = Number(epMatch[1]);
    const totalRaw = epMatch[2];
    const total = totalRaw && /^\d+$/.test(totalRaw) ? Number.parseInt(totalRaw, 10) : null;
    return {
      episode: text,
      episode_number: Number.isFinite(epNum) ? epNum : null,
      total_episodes: total,
      rating: null,
    };
  }

  const numMatch = text.match(/^(\d+(?:\.\d+)?)$/);
  if (numMatch) {
    const val = Number(numMatch[1]);
    return {
      episode: null,
      episode_number: null,
      total_episodes: null,
      rating: Number.isFinite(val) ? val : null,
    };
  }

  return { episode: text, episode_number: null, total_episodes: null, rating: null };
}

export function parseProductCard($, element, baseUrl = CONFIG.baseUrl) {
  const card = $(element);
  const titleLink = card.find('.product__item__text h5 a').first();
  const picLink = card.find('.product__item__pic').closest('a').first();
  const pic = card.find('.product__item__pic').first();

  const href = titleLink.attr('href') || picLink.attr('href') || null;
  const url = resolveUrl(href, baseUrl);
  const pathInfo = parseAnimePathInfo(url);

  const title = cleanText(titleLink.text());
  const poster = resolveUrl(pic.attr('data-setbg') || pic.find('img').attr('src'), baseUrl);
  const badgeRaw = cleanText(card.find('.ep').first().text());
  const badge = parseEpisodeBadge(badgeRaw);

  const tags = card
    .find('.product__item__text ul li')
    .map((_, li) => cleanText($(li).text()))
    .get()
    .filter((t) => t && t !== 'Loading...');

  const type = tags[0] || null;
  const quality = tags[1] || null;

  return {
    anime_id: pathInfo.anime_id,
    slug: pathInfo.slug,
    title,
    url,
    anime_url: pathInfo.anime_url || url,
    poster,
    episode: badge.episode,
    episode_number: badge.episode_number ?? pathInfo.episode_number,
    total_episodes: badge.total_episodes,
    rating: badge.rating,
    type,
    quality,
  };
}

export function parseHeroSlider($, baseUrl = CONFIG.baseUrl) {
  const items = [];
  $('.hero__items').each((_, el) => {
    const item = $(el);
    const title = cleanText(item.find('h2').first().text());
    const description = cleanText(item.find('p').first().text()) || null;
    const animeHref = item.find('a[href*="/anime/"]').first().attr('href') || null;
    const url = resolveUrl(animeHref, baseUrl);
    const pathInfo = parseAnimePathInfo(url);
    const banner = resolveUrl(item.attr('data-setbg'), baseUrl);

    const genres = [];
    item.find('a[href*="/properties/genre/"]').each((__, aEl) => {
      const a = $(aEl);
      const name = cleanText(a.find('.label').text() || a.text());
      const gUrl = resolveUrl(a.attr('href'), baseUrl);
      const slug = gUrl ? new URL(gUrl).pathname.split('/').filter(Boolean).pop() : null;
      if (name && gUrl) genres.push({ name, slug, url: gUrl });
    });

    if (title && url) {
      items.push({
        anime_id: pathInfo.anime_id,
        slug: pathInfo.slug,
        title,
        description,
        url,
        banner,
        genres,
      });
    }
  });
  return items;
}

export function parseTopViewedSidebar($, baseUrl = CONFIG.baseUrl) {
  const items = [];
  $('.product__sidebar .product__sidebar__view__item').each((_, el) => {
    const item = $(el);
    const parentLink = item.closest('a').attr('href') || item.find('a').first().attr('href') || null;
    const url = resolveUrl(parentLink, baseUrl);
    const pathInfo = parseAnimePathInfo(url);
    const title = cleanText(item.find('.sidebar-title-h5, h5').first().text());
    const poster = resolveUrl(item.attr('data-setbg'), baseUrl);
    const ratingRaw = cleanText(item.find('.ep').first().text());
    const ratingMatch = ratingRaw.match(/(\d+(?:\.\d+)?)/);
    const rating = ratingMatch ? Number(ratingMatch[1]) : null;

    if (title) {
      items.push({
        rank: items.length + 1,
        anime_id: pathInfo.anime_id,
        slug: pathInfo.slug,
        title,
        url,
        rating,
        poster,
      });
    }
  });
  return items;
}

export function parseHomePage(html, pageUrl = CONFIG.baseUrl) {
  const $ = cheerio.load(html);

  const hero = parseHeroSlider($, pageUrl);
  const ongoing = [];
  const finished = [];
  const movies = [];
  const sectionLinks = {};

  $('.trending__product').each((_, blockEl) => {
    const block = $(blockEl);
    const heading = cleanText(block.find('.section-title h4').first().text());
    const viewAll = resolveUrl(block.find('.btn__all a').first().attr('href'), pageUrl);
    const cards = [];

    block.find('.product__item').each((__, cardEl) => {
      const parsed = parseProductCard($, cardEl, pageUrl);
      if (parsed.title && parsed.url) cards.push(parsed);
    });

    const lower = heading.toLowerCase();
    if (lower.includes('sedang tayang') || lower.includes('ongoing')) {
      ongoing.push(...cards);
      if (viewAll) sectionLinks.ongoing = viewAll;
    } else if (lower.includes('selesai tayang') || lower.includes('finished')) {
      finished.push(...cards);
      if (viewAll) sectionLinks.finished = viewAll;
    } else if (lower.includes('film') || lower.includes('movie')) {
      movies.push(...cards);
      if (viewAll) sectionLinks.movies = viewAll;
    }
  });

  const topSeason = parseTopViewedSidebar($, pageUrl);

  return {
    hero,
    ongoing,
    finished,
    movies,
    top_season: topSeason,
    section_links: sectionLinks,
  };
}
