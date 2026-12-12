import { CONFIG } from '../config.js';
import { fetchHtml } from '../http.js';
import { parseListingPage, parseGenresPage } from '../parsers/listing.js';

export function buildCatalogUrl({ kind = 'ongoing', orderBy = 'updated', page = 1 } = {}) {
  const safeKind = CONFIG.quickKinds.includes(kind) ? kind : 'ongoing';
  const safeOrder = CONFIG.validOrders.includes(orderBy) ? orderBy : 'updated';
  const pathname = safeKind === 'all' ? '/anime' : `/quick/${safeKind}`;
  const url = new URL(pathname, CONFIG.baseUrl);
  url.searchParams.set('order_by', safeOrder);
  if (page > 1) url.searchParams.set('page', String(page));
  return url.toString();
}

export async function scrapeCatalog({ kind = 'ongoing', orderBy = 'updated', page = 1 } = {}) {
  const safeKind = CONFIG.quickKinds.includes(kind) ? kind : 'ongoing';
  const safeOrder = CONFIG.validOrders.includes(orderBy) ? orderBy : 'updated';
  const pageNum = Math.max(1, Number.parseInt(String(page || 1), 10) || 1);

  const targetUrl = buildCatalogUrl({ kind: safeKind, orderBy: safeOrder, page: pageNum });
  const { html, url: finalUrl, status } = await fetchHtml(targetUrl);
  const parsed = parseListingPage(html, finalUrl);

  return {
    author: CONFIG.author,
    source: CONFIG.source,
    stage: 'catalog',
    scraped_at: new Date().toISOString(),
    request: {
      url: finalUrl,
      status,
      kind: safeKind,
      order_by: safeOrder,
      page: pageNum,
    },
    pagination: parsed.pagination,
    meta: {
      heading: parsed.heading,
      total_items: parsed.items.length,
    },
    data: parsed.items,
  };
}

export function buildSearchUrl({ query, orderBy = 'latest', page = 1 } = {}) {
  const trimmed = String(query || '').trim();
  if (!trimmed) throw new Error('Search query is required.');
  const safeOrder = CONFIG.validOrders.includes(orderBy) ? orderBy : 'latest';
  const url = new URL('/anime', CONFIG.baseUrl);
  url.searchParams.set('search', trimmed);
  url.searchParams.set('order_by', safeOrder);
  if (page > 1) url.searchParams.set('page', String(page));
  return url.toString();
}

export async function scrapeSearch({ query, orderBy = 'latest', page = 1 } = {}) {
  const trimmed = String(query || '').trim();
  if (!trimmed) throw new Error('Search query is required.');
  const safeOrder = CONFIG.validOrders.includes(orderBy) ? orderBy : 'latest';
  const pageNum = Math.max(1, Number.parseInt(String(page || 1), 10) || 1);

  const targetUrl = buildSearchUrl({ query: trimmed, orderBy: safeOrder, page: pageNum });
  const { html, url: finalUrl, status } = await fetchHtml(targetUrl);
  const parsed = parseListingPage(html, finalUrl);

  return {
    author: CONFIG.author,
    source: CONFIG.source,
    stage: 'search',
    scraped_at: new Date().toISOString(),
    request: {
      url: finalUrl,
      status,
      query: trimmed,
      order_by: safeOrder,
      page: pageNum,
    },
    pagination: parsed.pagination,
    meta: {
      heading: parsed.heading,
      total_items: parsed.items.length,
    },
    data: parsed.items,
  };
}

export async function scrapeGenres() {
  const targetUrl = `${CONFIG.baseUrl}/properties/genre`;
  const { html, url: finalUrl, status } = await fetchHtml(targetUrl);
  const genres = parseGenresPage(html, finalUrl);

  return {
    author: CONFIG.author,
    source: CONFIG.source,
    stage: 'genres',
    scraped_at: new Date().toISOString(),
    request: {
      url: finalUrl,
      status,
    },
    meta: {
      total_items: genres.length,
    },
    data: genres,
  };
}

export async function scrapeByGenre({ slug, orderBy = 'updated', page = 1 } = {}) {
  const cleanSlug = String(slug || '')
    .trim()
    .toLowerCase()
    .replace(/^\/?properties\/genre\//, '')
    .replace(/^\/+|\/+$/g, '');
  if (!cleanSlug) throw new Error('Genre slug is required.');

  const safeOrder = CONFIG.validOrders.includes(orderBy) ? orderBy : 'updated';
  const pageNum = Math.max(1, Number.parseInt(String(page || 1), 10) || 1);

  const url = new URL(`/properties/genre/${encodeURIComponent(cleanSlug)}`, CONFIG.baseUrl);
  url.searchParams.set('order_by', safeOrder);
  if (pageNum > 1) url.searchParams.set('page', String(pageNum));

  const { html, url: finalUrl, status } = await fetchHtml(url.toString());
  const parsed = parseListingPage(html, finalUrl);

  return {
    author: CONFIG.author,
    source: CONFIG.source,
    stage: 'genre',
    scraped_at: new Date().toISOString(),
    request: {
      url: finalUrl,
      status,
      slug: cleanSlug,
      order_by: safeOrder,
      page: pageNum,
    },
    pagination: parsed.pagination,
    meta: {
      heading: parsed.heading,
      total_items: parsed.items.length,
    },
    data: parsed.items,
  };
}

export async function scrapeSchedule({ day = 'all', page = 1 } = {}) {
  const safeDay = CONFIG.scheduleDays.includes(day) ? day : 'all';
  const pageNum = Math.max(1, Number.parseInt(String(page || 1), 10) || 1);

  const url = new URL('/schedule', CONFIG.baseUrl);
  url.searchParams.set('scheduled_day', safeDay);
  if (pageNum > 1) url.searchParams.set('page', String(pageNum));

  const { html, url: finalUrl, status } = await fetchHtml(url.toString());
  const parsed = parseListingPage(html, finalUrl);

  return {
    author: CONFIG.author,
    source: CONFIG.source,
    stage: 'schedule',
    scraped_at: new Date().toISOString(),
    request: {
      url: finalUrl,
      status,
      day: safeDay,
      page: pageNum,
    },
    pagination: parsed.pagination,
    meta: {
      heading: parsed.heading || 'Jadwal Rilis',
      total_items: parsed.items.length,
    },
    data: parsed.items,
  };
}
