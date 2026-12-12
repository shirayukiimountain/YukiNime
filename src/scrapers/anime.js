import { CONFIG } from '../config.js';
import { fetchHtml, parseAnimePathInfo } from '../http.js';
import { parseAnimeDetailPage, parseEpisodePage } from '../parsers/anime.js';

export function resolveAnimeRef(input, slugArg = null) {
  if (typeof input === 'object' && input !== null) {
    return { id: String(input.id), slug: String(input.slug) };
  }

  const raw = String(input || '').trim();
  if (!raw) throw new Error('Anime ID/slug or URL is required.');

  if (slugArg) {
    return { id: raw, slug: String(slugArg).trim() };
  }

  const fromUrl = parseAnimePathInfo(raw);
  if (fromUrl.anime_id && fromUrl.slug) {
    return { id: String(fromUrl.anime_id), slug: fromUrl.slug };
  }

  const pairMatch = raw.replace(/^\/+|\/+$/g, '').match(/^(\d+)\/([^/]+)/);
  if (pairMatch) {
    return { id: pairMatch[1], slug: pairMatch[2] };
  }

  throw new Error(
    `Invalid anime reference "${raw}". Expected "<id>/<slug>" or full Kuramanime URL.`
  );
}

export async function scrapeAnimeDetail(ref, slugArg = null) {
  const { id, slug } = resolveAnimeRef(ref, slugArg);
  const targetUrl = `${CONFIG.baseUrl}/anime/${encodeURIComponent(id)}/${encodeURIComponent(slug)}`;
  const { html, url: finalUrl, status } = await fetchHtml(targetUrl);
  const detail = parseAnimeDetailPage(html, finalUrl);

  return {
    author: CONFIG.author,
    source: CONFIG.source,
    stage: 'anime_detail',
    scraped_at: new Date().toISOString(),
    request: {
      url: finalUrl,
      status,
      anime_id: Number(id),
      slug,
    },
    data: detail,
  };
}

export async function scrapeEpisode(ref, episodeArg = null, slugArg = null) {
  let id;
  let slug;
  let episode;

  if (typeof ref === 'object' && ref !== null) {
    id = String(ref.id);
    slug = String(ref.slug);
    episode = String(ref.episode);
  } else {
    const raw = String(ref || '').trim();
    const parsed = parseAnimePathInfo(raw);
    if (parsed.anime_id && parsed.slug && parsed.episode_number !== null && !episodeArg) {
      id = String(parsed.anime_id);
      slug = parsed.slug;
      episode = String(parsed.episode_number);
    } else {
      const resolved = resolveAnimeRef(raw, slugArg);
      id = resolved.id;
      slug = resolved.slug;
      episode = String(episodeArg || '').trim();
    }
  }

  if (!id || !slug || !episode) {
    throw new Error('Anime id, slug, and episode number are required.');
  }

  const targetUrl = `${CONFIG.baseUrl}/anime/${encodeURIComponent(id)}/${encodeURIComponent(
    slug
  )}/episode/${encodeURIComponent(episode)}`;
  const { html, url: finalUrl, status } = await fetchHtml(targetUrl);
  const detail = parseEpisodePage(html, finalUrl);

  return {
    author: CONFIG.author,
    source: CONFIG.source,
    stage: 'episode',
    scraped_at: new Date().toISOString(),
    request: {
      url: finalUrl,
      status,
      anime_id: Number(id),
      slug,
      episode: Number(episode) || episode,
    },
    data: detail,
  };
}
