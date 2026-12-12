import * as cheerio from 'cheerio';
import { CONFIG } from '../config.js';
import { resolveUrl } from '../http.js';
import { parseProductCard } from './home.js';

function cleanText(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parsePagination($, pageUrl = CONFIG.baseUrl) {
  const nav = $('.product__pagination').first();
  const currentText = cleanText(nav.find('.current-page').first().text());

  let currentPage = Number.parseInt(currentText, 10);
  if (!Number.isInteger(currentPage) || currentPage < 1) {
    try {
      const p = Number.parseInt(new URL(pageUrl).searchParams.get('page') || '1', 10);
      currentPage = Number.isInteger(p) && p > 0 ? p : 1;
    } catch {
      currentPage = 1;
    }
  }

  let totalPages = currentPage;
  let nextUrl = null;
  let prevUrl = null;

  nav.find('a').each((_, el) => {
    const a = $(el);
    const text = cleanText(a.text());
    const href = a.attr('href');
    if (/^\d+$/.test(text)) {
      const n = Number.parseInt(text, 10);
      if (n > totalPages) totalPages = n;
    }
    if (href) {
      try {
        const resolved = resolveUrl(href, pageUrl);
        const targetPage = Number.parseInt(new URL(resolved).searchParams.get('page') || '0', 10);
        if (targetPage === currentPage + 1 && !nextUrl) nextUrl = resolved;
        if (targetPage === currentPage - 1 && !prevUrl) prevUrl = resolved;
      } catch {
        // ignore invalid href
      }
    }
  });

  return {
    current_page: currentPage,
    total_pages: totalPages,
    has_next: Boolean(nextUrl) || currentPage < totalPages,
    has_prev: Boolean(prevUrl) || currentPage > 1,
    next_url: nextUrl,
    prev_url: prevUrl,
  };
}

export function parseListingPage(html, pageUrl = CONFIG.baseUrl) {
  const $ = cheerio.load(html);
  const heading = cleanText($('.section-title h4').first().text()) || null;

  const items = [];
  $('#animeList .product__item, .product__page__content .product__item').each((_, el) => {
    const parsed = parseProductCard($, el, pageUrl);

    // Clean schedule-style "Selanjutnya: Ep 76" if present in .ep
    const rawEp = cleanText($(el).find('.ep').first().text()).replace(/Loading\.\.\./gi, '').trim();
    const nextEpMatch = rawEp.match(/Selanjutnya:\s*Ep\s*(\d+(?:\.\d+)?)/i);
    if (nextEpMatch) {
      parsed.episode = `Selanjutnya: Ep ${nextEpMatch[1]}`;
      parsed.episode_number = Number(nextEpMatch[1]);
    }

    if (parsed.title && parsed.url) {
      items.push(parsed);
    }
  });

  // Deduplicate in case both selectors matched nested elements
  const seen = new Set();
  const uniqueItems = [];
  for (const item of items) {
    const key = `${item.anime_id || ''}:${item.url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueItems.push(item);
  }

  return {
    heading,
    pagination: parsePagination($, pageUrl),
    items: uniqueItems,
  };
}

export function parseGenresPage(html, pageUrl = CONFIG.baseUrl) {
  const $ = cheerio.load(html);
  const seen = new Set();
  const genres = [];

  $('a[href*="/properties/genre/"]').each((_, el) => {
    const a = $(el);
    const name = cleanText(a.text());
    const rawHref = cleanText(a.attr('href'));
    const fullUrl = resolveUrl(rawHref, pageUrl);
    if (!name || !fullUrl) return;

    try {
      const u = new URL(fullUrl);
      const match = u.pathname.match(/^\/properties\/genre\/([^/]+)$/);
      if (!match) return;
      const slug = match[1];
      if (seen.has(slug)) return;
      seen.add(slug);
      genres.push({
        name,
        slug,
        url: `${CONFIG.baseUrl}/properties/genre/${slug}`,
      });
    } catch {
      // ignore invalid URL
    }
  });

  return genres;
}
