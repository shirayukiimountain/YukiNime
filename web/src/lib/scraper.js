import { CONFIG } from '../../../src/config.js';
import { scrapeHome } from '../../../src/scrapers/home.js';
import {
  scrapeCatalog,
  scrapeSearch,
  scrapeGenres,
  scrapeByGenre,
  scrapeSchedule,
} from '../../../src/scrapers/list.js';
import { scrapeAnimeDetail, scrapeEpisode } from '../../../src/scrapers/anime.js';
import {
  scrapeAnichinHome,
  scrapeAnichinCatalog,
  scrapeAnichinSearch,
  scrapeAnichinGenres,
  scrapeAnichinByGenre,
  scrapeAnichinSchedule,
  scrapeAnichinDetail,
  scrapeAnichinEpisode,
} from '../../../src/providers/anichin/scraper.js';
import { inferProviderFromId, normalizeProvider } from '@/lib/providers';

const TTL_SHORT = 60_000;
const TTL_LONG = 180_000;
const MAX_CACHE = 240;
const cache = new Map();

function proxyAnichinImage(url) {
  if (!url) return null;
  if (url.startsWith('/api/image?')) return url;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host === 'anichin.moe' || host.endsWith('.anichin.moe')) {
      return `/api/image?url=${encodeURIComponent(url)}`;
    }
  } catch {
    // leave non-URL values untouched
  }
  return url;
}

function rewriteAnichinCard(item) {
  if (!item || typeof item !== 'object') return item;
  return {
    ...item,
    ...(item.poster ? { poster: proxyAnichinImage(item.poster) } : {}),
    ...(item.banner ? { banner: proxyAnichinImage(item.banner) } : {}),
  };
}

function rewriteAnichinPayload(res, type) {
  if (!res || !res.data) return res;
  if (type === 'home') {
    return {
      ...res,
      data: {
        ...res.data,
        hero: (res.data.hero || []).map(rewriteAnichinCard),
        ongoing: (res.data.ongoing || []).map(rewriteAnichinCard),
        finished: (res.data.finished || []).map(rewriteAnichinCard),
        movies: (res.data.movies || []).map(rewriteAnichinCard),
        top_season: (res.data.top_season || []).map(rewriteAnichinCard),
      },
    };
  }
  if (type === 'list') {
    return {
      ...res,
      data: (res.data || []).map(rewriteAnichinCard),
    };
  }
  if (type === 'detail') {
    return {
      ...res,
      data: rewriteAnichinCard(res.data),
    };
  }
  return res;
}

function getCached(key) {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    cache.delete(key);
    return null;
  }
  return hit.value;
}

function setCached(key, value, ttl) {
  if (cache.size >= MAX_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttl });
}

export { CONFIG };

export async function getHomeData({ provider } = {}) {
  const p = normalizeProvider(provider);
  const key = `${p}:home:all`;
  const hit = getCached(key);
  if (hit) return hit;

  const res =
    p === 'anichin'
      ? rewriteAnichinPayload(await scrapeAnichinHome(), 'home')
      : { ...(await scrapeHome({ section: 'all' })), provider: 'kuramanime' };

  setCached(key, res, TTL_SHORT);
  return res;
}

export async function getCatalogData({
  provider,
  kind = 'ongoing',
  orderBy = 'updated',
  page = 1,
} = {}) {
  const p = normalizeProvider(provider);
  const key = `${p}:catalog:${kind}:${orderBy}:${page}`;
  const hit = getCached(key);
  if (hit) return hit;

  const res =
    p === 'anichin'
      ? rewriteAnichinPayload(await scrapeAnichinCatalog({ kind, orderBy, page }), 'list')
      : { ...(await scrapeCatalog({ kind, orderBy, page })), provider: 'kuramanime' };

  setCached(key, res, TTL_SHORT);
  return res;
}

export async function getSearchData({
  provider,
  query,
  orderBy = 'latest',
  page = 1,
} = {}) {
  const p = normalizeProvider(provider);
  const key = `${p}:search:${query}:${orderBy}:${page}`;
  const hit = getCached(key);
  if (hit) return hit;

  const res =
    p === 'anichin'
      ? rewriteAnichinPayload(await scrapeAnichinSearch({ query, orderBy, page }), 'list')
      : { ...(await scrapeSearch({ query, orderBy, page })), provider: 'kuramanime' };

  setCached(key, res, TTL_SHORT);
  return res;
}

export async function getGenresData({ provider } = {}) {
  const p = normalizeProvider(provider);
  const key = `${p}:genres:all`;
  const hit = getCached(key);
  if (hit) return hit;

  const res =
    p === 'anichin'
      ? await scrapeAnichinGenres()
      : { ...(await scrapeGenres()), provider: 'kuramanime' };

  setCached(key, res, TTL_LONG);
  return res;
}

export async function getByGenreData({
  provider,
  slug,
  orderBy = 'updated',
  page = 1,
} = {}) {
  const p = normalizeProvider(provider);
  const key = `${p}:genre:${slug}:${orderBy}:${page}`;
  const hit = getCached(key);
  if (hit) return hit;

  const res =
    p === 'anichin'
      ? rewriteAnichinPayload(await scrapeAnichinByGenre({ slug, orderBy, page }), 'list')
      : { ...(await scrapeByGenre({ slug, orderBy, page })), provider: 'kuramanime' };

  setCached(key, res, TTL_SHORT);
  return res;
}

export async function getScheduleData({ provider, day = 'all', page = 1 } = {}) {
  const p = normalizeProvider(provider);
  const key = `${p}:schedule:${day}:${page}`;
  const hit = getCached(key);
  if (hit) return hit;

  const res =
    p === 'anichin'
      ? rewriteAnichinPayload(await scrapeAnichinSchedule({ day, page }), 'list')
      : { ...(await scrapeSchedule({ day, page })), provider: 'kuramanime' };

  setCached(key, res, TTL_SHORT);
  return res;
}

export async function getAnimeDetailData({ id, slug }) {
  const p = inferProviderFromId(id);
  const key = `${p}:anime:${id}:${slug}`;
  const hit = getCached(key);
  if (hit) return hit;

  const res =
    p === 'anichin'
      ? rewriteAnichinPayload(await scrapeAnichinDetail({ slug }), 'detail')
      : { ...(await scrapeAnimeDetail({ id, slug })), provider: 'kuramanime' };

  setCached(key, res, TTL_LONG);
  return res;
}

export async function getEpisodeData({ id, slug, episode }) {
  const p = inferProviderFromId(id);
  const key = `${p}:ep:${id}:${slug}:${episode}`;
  const hit = getCached(key);
  if (hit) return hit;

  const res =
    p === 'anichin'
      ? await scrapeAnichinEpisode({ slug, episode })
      : { ...(await scrapeEpisode({ id, slug, episode })), provider: 'kuramanime' };

  setCached(key, res, TTL_SHORT);
  return res;
}
