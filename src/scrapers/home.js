import { CONFIG } from '../config.js';
import { fetchHtml } from '../http.js';
import { parseHomePage } from '../parsers/home.js';

const VALID_SECTIONS = ['all', 'hero', 'ongoing', 'finished', 'movies', 'top_season'];

export async function scrapeHome({ section = 'all' } = {}) {
  const safeSection = VALID_SECTIONS.includes(section) ? section : 'all';
  const targetUrl = `${CONFIG.baseUrl}/`;
  const { html, url: finalUrl, status } = await fetchHtml(targetUrl);
  const parsed = parseHomePage(html, finalUrl);

  const data =
    safeSection === 'all'
      ? {
          hero: parsed.hero,
          ongoing: parsed.ongoing,
          finished: parsed.finished,
          movies: parsed.movies,
          top_season: parsed.top_season,
        }
      : parsed[safeSection];

  return {
    author: CONFIG.author,
    source: CONFIG.source,
    stage: 'home',
    section: safeSection,
    scraped_at: new Date().toISOString(),
    request: {
      url: finalUrl,
      status,
    },
    meta: {
      counts: {
        hero: parsed.hero.length,
        ongoing: parsed.ongoing.length,
        finished: parsed.finished.length,
        movies: parsed.movies.length,
        top_season: parsed.top_season.length,
      },
      section_links: parsed.section_links,
    },
    data,
  };
}
