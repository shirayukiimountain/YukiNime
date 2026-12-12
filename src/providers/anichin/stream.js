import { ANICHIN_CONFIG } from './config.js';
import {
  cleanAnichinSlug,
  extractAnichinMirrors,
  fetchAnichinHtml,
  resolveAnichinEpisodeSlug,
} from './scraper.js';

const BASE_URL = ANICHIN_CONFIG.baseUrl;
const UA = ANICHIN_CONFIG.userAgent;
const STREAM_TTL_MS = 8 * 60 * 1000;
const MAX_CACHE = 60;

const streamCache = new Map();
const inflight = new Map();

function getCached(key) {
  const hit = streamCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    streamCache.delete(key);
    return null;
  }
  return hit.value;
}

function setCached(key, value) {
  if (streamCache.size >= MAX_CACHE) {
    const oldest = streamCache.keys().next().value;
    if (oldest !== undefined) streamCache.delete(oldest);
  }
  streamCache.set(key, { value, expiresAt: Date.now() + STREAM_TTL_MS });
}

/**
 * Pure safe Dean Edwards p,a,c,k,e,d unpacker without eval.
 */
function unpackDeanEdwards(packed = '') {
  if (!packed) return '';
  const match = packed.match(
    /}\s*\('([\s\S]+?)',\s*(\d+),\s*(\d+),\s*'([\s\S]+?)'\.split\('\|'\)/
  );
  if (!match) return '';
  const [, p, aStr, cStr, kStr] = match;
  const a = Number.parseInt(aStr, 10);
  const c = Number.parseInt(cStr, 10);
  const words = kStr.split('|');
  const dict = {};
  for (let i = 0; i < c; i += 1) {
    const key = i.toString(a);
    dict[key] = words[i] || key;
  }
  return p.replace(/\b\w+\b/g, (token) =>
    Object.prototype.hasOwnProperty.call(dict, token) ? dict[token] : token
  );
}

const QUALITY_LABELS = {
  ultra: '1080p',
  full: '1080p',
  hd: '720p',
  sd: '480p',
  low: '360p',
  lowest: '240p',
  mobile: '144p',
};

const QUALITY_SCORE = {
  '1080p': 1080,
  '720p': 720,
  '480p': 480,
  '360p': 360,
  '240p': 240,
  '144p': 144,
};

async function extractFromOkru(okUrl, watchUrl) {
  const res = await fetchAnichinHtml(okUrl, { Referer: watchUrl });
  if (!res.ok || !res.html) return { mp4s: [], hls: [] };

  const okHtml = res.html;
  const optMatch =
    okHtml.match(/data-options=["']([^"']+)["']/i) ||
    okHtml.match(/data-movie-options=["']([^"']+)["']/i);

  let meta = null;
  if (optMatch) {
    try {
      const rawJson = optMatch[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&');
      const optJson = JSON.parse(rawJson);
      meta =
        typeof optJson.flashvars?.metadata === 'string'
          ? JSON.parse(optJson.flashvars.metadata)
          : optJson.flashvars?.metadata || null;
    } catch {
      meta = null;
    }
  }

  const mp4s = [];
  const hls = [];
  const seen = new Set();
  const headers = { Referer: 'https://ok.ru/', 'User-Agent': UA };

  let hlsUrl = meta?.hlsManifestUrl || null;
  if (!hlsUrl) {
    const unescaped = okHtml.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    const hlsMatch = unescaped.match(/"hlsManifestUrl":\s*"([^"]+)"/i);
    if (hlsMatch) {
      hlsUrl = hlsMatch[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
    }
  }
  if (hlsUrl && !seen.has(hlsUrl)) {
    seen.add(hlsUrl);
    hls.push({ quality: '720p', url: hlsUrl, format: 'HLS', server: 'okru', headers });
  }

  if (Array.isArray(meta?.videos)) {
    for (const v of meta.videos) {
      if (!v?.url || seen.has(v.url)) continue;
      seen.add(v.url);
      const qLabel = QUALITY_LABELS[v.name] || v.name || '720p';
      mp4s.push({ quality: qLabel, url: v.url, format: 'MP4', server: 'okru', headers });
    }
  }

  return { mp4s, hls };
}

async function extractM3u8FromEmbed(embedUrl, watchUrl, serverId, refererOverride = null) {
  const res = await fetchAnichinHtml(embedUrl, { Referer: watchUrl });
  if (!res.ok || !res.html) return { mp4s: [], hls: [] };

  const unpacked = unpackDeanEdwards(res.html);
  const target = unpacked || res.html;
  const hls = [];
  const seen = new Set();
  const headers = { Referer: refererOverride || embedUrl, 'User-Agent': UA };

  for (const m of target.matchAll(/https?:\/\/[^\s"'<>]+\.m3u8[^\s"'<>]*/gi)) {
    const streamUrl = m[0];
    if (seen.has(streamUrl)) continue;
    seen.add(streamUrl);
    hls.push({
      quality: serverId === 'streamruby' ? '720p' : '1080p',
      url: streamUrl,
      format: 'HLS',
      server: serverId,
      headers,
    });
  }

  return { mp4s: [], hls };
}

async function extractFromMirror(mirror, watchUrl) {
  if (mirror.id === 'okru') return extractFromOkru(mirror.src, watchUrl);
  if (mirror.id === 'vidhide') return extractM3u8FromEmbed(mirror.src, watchUrl, 'vidhide');
  if (mirror.id === 'streamruby') return extractM3u8FromEmbed(mirror.src, watchUrl, 'streamruby');
  if (mirror.id === 'rumble') {
    return extractM3u8FromEmbed(mirror.src, watchUrl, 'rumble', 'https://rumble.com/');
  }
  return { mp4s: [], hls: [] };
}

/**
 * Resolve playable direct MP4 / HLS / embed stream for an Anichin episode.
 */
export async function resolveAnichinStream({ slug: slugInput, episode, server = null } = {}) {
  if (!slugInput || !episode) {
    throw new Error('Anichin slug and episode are required.');
  }

  const slug = cleanAnichinSlug(slugInput);
  const key = `anichin:${slug}:${episode}:${server || 'auto'}`;
  const hit = getCached(key);
  if (hit) return { ...hit, cached: true };
  if (inflight.has(key)) return inflight.get(key);

  const task = (async () => {
    const { epSlug } = await resolveAnichinEpisodeSlug(slug, episode);
    let watchUrl = `${BASE_URL}/${epSlug}/`;
    let pageRes = await fetchAnichinHtml(watchUrl);
    if (!pageRes.ok) {
      const altSlug = `${slug}-episode-${episode}-subtitle-indonesia`;
      if (altSlug !== epSlug) {
        watchUrl = `${BASE_URL}/${altSlug}/`;
        pageRes = await fetchAnichinHtml(watchUrl);
      }
    }
    if (!pageRes.ok) {
      throw new Error(`Halaman episode Anichin tidak ditemukan: ${epSlug}`);
    }

    const mirrors = extractAnichinMirrors(pageRes.html);
    if (mirrors.length === 0) {
      throw new Error('Tidak ditemukan mirror video di halaman episode Anichin.');
    }

    // Assign stable deduplicated server IDs matching scrapeAnichinEpisode
    const seenIds = new Set();
    const indexedMirrors = mirrors.map((m) => {
      let id = m.id;
      let suffix = 2;
      while (seenIds.has(id)) {
        id = `${m.id}-${suffix}`;
        suffix += 1;
      }
      seenIds.add(id);
      return { ...m, uniqueId: id };
    });

    // If user requested a specific embed-only mirror directly, return its embedUrl immediately
    const requested = server ? indexedMirrors.find((m) => m.uniqueId === server) : null;
    if (requested && !requested.extractable) {
      const embedResult = {
        provider: 'anichin',
        url: null,
        sources: [],
        hls: null,
        embedUrl: requested.src,
        server: requested.uniqueId,
        title: null,
        episodeUrl: pageRes.url,
        captions: [
          {
            language: 'Indonesian',
            code: 'id',
            type: 'hardsub',
            note: 'Subtitle Indonesia terpasang langsung pada video (Hardsub)',
          },
        ],
        resolved_at: new Date().toISOString(),
        cached: false,
      };
      setCached(key, embedResult);
      return embedResult;
    }

    // Order candidates: requested mirror first, then remaining extractable mirrors
    const candidates = [];
    if (requested) candidates.push(requested);
    for (const m of indexedMirrors) {
      if (m.extractable && m !== requested) candidates.push(m);
    }

    let mp4Sources = [];
    let hlsSources = [];
    let usedServer = requested?.uniqueId || indexedMirrors[0]?.uniqueId || 'okru';
    let fallbackEmbed = requested?.src || indexedMirrors[0]?.src || null;

    for (const cand of candidates) {
      try {
        const extracted = await extractFromMirror(cand, pageRes.url);
        if (extracted.mp4s.length > 0) {
          mp4Sources = extracted.mp4s;
          hlsSources = extracted.hls;
          usedServer = cand.uniqueId;
          fallbackEmbed = cand.src;
          break;
        }
        if (extracted.hls.length > 0 && hlsSources.length === 0) {
          hlsSources = extracted.hls;
          usedServer = cand.uniqueId;
          fallbackEmbed = cand.src;
          // If user explicitly picked this non-OK.ru server, stop here
          if (requested && cand === requested) break;
        }
      } catch {
        // try next mirror
      }
    }

    // Deduplicate & sort MP4 qualities highest first
    const byQuality = new Map();
    for (const s of mp4Sources) {
      if (!byQuality.has(s.quality)) byQuality.set(s.quality, s);
    }
    const sortedMp4 = [...byQuality.values()].sort((a, b) => {
      const sa = QUALITY_SCORE[a.quality] || Number.parseInt(a.quality, 10) || 0;
      const sb = QUALITY_SCORE[b.quality] || Number.parseInt(b.quality, 10) || 0;
      return sb - sa;
    });

    const primaryHls = hlsSources[0]?.url || null;
    const primaryUrl = sortedMp4[0]?.url || primaryHls || null;

    if (!primaryUrl && !fallbackEmbed) {
      throw new Error('Video stream Anichin tidak dapat diekstrak dari server manapun.');
    }

    const result = {
      provider: 'anichin',
      url: primaryUrl,
      sources: sortedMp4,
      hls: primaryHls,
      hlsHeaders: hlsSources[0]?.headers || null,
      embedUrl: fallbackEmbed,
      server: usedServer,
      title: null,
      episodeUrl: pageRes.url,
      captions: [
        {
          language: 'Indonesian',
          code: 'id',
          type: 'hardsub',
          note: 'Subtitle Indonesia terpasang langsung pada video (Hardsub)',
        },
      ],
      resolved_at: new Date().toISOString(),
      cached: false,
    };

    setCached(key, result);
    return result;
  })();

  inflight.set(key, task);
  try {
    return await task;
  } finally {
    inflight.delete(key);
  }
}

export function __resetAnichinStreamCache() {
  streamCache.clear();
}
