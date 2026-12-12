import { CONFIG } from './config.js';
import { createScopedFetcher } from './proxy.js';

const STREAM_TTL_MS = 8 * 60 * 1000;
const MAX_CACHE = 60;
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const BEARER_TOKEN = process.env.KURAMANIME_BEARER || 'kJuHHkaqcBFXiGMHQf6bJw8YAyDcwGD8Ur';

const envCache = { value: null, expiresAt: 0 };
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
  if (streamCache.size >= MAX_CACHE) streamCache.delete(streamCache.keys().next().value);
  streamCache.set(key, { value, expiresAt: Date.now() + STREAM_TTL_MS });
}

async function request(url, options = {}, fetcher = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    return await fetcher(url, {
      ...options,
      headers: { 'User-Agent': UA, ...(options.headers || {}) },
      signal: controller.signal,
      redirect: 'follow',
    });
  } finally {
    clearTimeout(timer);
  }
}

async function getAuthEnv(fetcher = fetch) {
  if (envCache.value && Date.now() < envCache.expiresAt) return envCache.value;
  let jsName = 'wzl3ClXO8shDECR';
  try {
    const signalRes = await request(`${CONFIG.baseUrl}/assets/js/arc-signal.min.js?v=169`, {}, fetcher);
    const signalText = await signalRes.text();
    const fMatch = signalText.match(/f\s*=\s*"([^"]+)"/);
    if (fMatch) jsName = fMatch[1];
  } catch {
    /* keep default */
  }
  const text = await request(`${CONFIG.baseUrl}/assets/js/${jsName}.js`, {}, fetcher).then((r) => r.text());
  const pick = (key, fallback) => {
    const m = text.match(new RegExp(`${key}\\s*:\\s*['"]([^'"]+)['"]`));
    return m ? m[1] : fallback;
  };
  envCache.value = {
    prefix: pick('MIX_PREFIX_AUTH_ROUTE_PARAM', 'assets/'),
    route: pick('MIX_AUTH_ROUTE_PARAM', 'Ks6sqSgloPTlHMl.txt'),
    key: pick('MIX_AUTH_KEY', 'rFj8fp1nxMuNfKq'),
    token: pick('MIX_AUTH_TOKEN', 'ijjAwj6Jze0kscx'),
    pageTokenKey: pick('MIX_PAGE_TOKEN_KEY', 'Ub3BzhijicHXZdv'),
    streamServerKey: pick('MIX_STREAM_SERVER_KEY', 'C2XAPerzX1BM7V9'),
  };
  envCache.expiresAt = Date.now() + 30 * 60 * 1000;
  return envCache.value;
}

function cookieString(res) {
  const set = res.headers.getSetCookie?.() || [];
  return set.map((c) => c.split(';')[0]).join('; ');
}

function parseStreamSources(html) {
  const sources = [...html.matchAll(/<source[^>]*src="([^"]+)"[^>]*size="([^"]+)"/g)].map((m) => ({
    quality: `${m[2]}p`,
    url: m[1].replace(/&amp;/g, '&'),
  }));
  const hlsMatch = html.match(/data-hls-src="([^"]+)"/);
  const hls = hlsMatch ? hlsMatch[1].replace(/&amp;/g, '&') : null;
  return { sources, hls };
}

async function handshake(id, slug, episode, server, fetcher = fetch) {
  const env = await getAuthEnv(fetcher);
  const epUrl = `${CONFIG.baseUrl}/anime/${encodeURIComponent(id)}/${encodeURIComponent(
    slug
  )}/episode/${encodeURIComponent(episode)}`;

  const pageRes = await request(epUrl, {}, fetcher);
  if (!pageRes.ok) throw new Error(`Gagal membuka halaman episode: HTTP ${pageRes.status}`);
  const html = await pageRes.text();
  const csrf = html.match(/name="csrf-token" content="([^"]+)"/)?.[1] || '';
  const cookies = cookieString(pageRes);

  const tokenRes = await request(`${CONFIG.baseUrl}/${env.prefix}${env.route}`, {
    headers: {
      Referer: epUrl,
      Cookie: cookies,
      'X-Fuck-ID': `${env.key}:${env.token}`,
      'X-Request-ID': Math.random().toString(36).slice(2, 8),
      'X-Request-Index': '0',
      'X-Requested-With': 'XMLHttpRequest',
      'X-CSRF-TOKEN': csrf,
    },
  }, fetcher);
  if (!tokenRes.ok) throw new Error(`Gagal mengambil auth token: HTTP ${tokenRes.status}`);
  const pageToken = (await tokenRes.text()).trim();

  const postUrl = `${epUrl}?${env.pageTokenKey}=${encodeURIComponent(
    pageToken
  )}&${env.streamServerKey}=${encodeURIComponent(server || 'kuramadrive')}&page=1`;
  const postRes = await request(postUrl, {
    method: 'POST',
    headers: {
      Referer: epUrl,
      Cookie: cookies,
      'X-Requested-With': 'XMLHttpRequest',
      'X-CSRF-TOKEN': csrf,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: `authorization=${encodeURIComponent(BEARER_TOKEN)}`,
  }, fetcher);
  if (!postRes.ok) throw new Error(`Handshake player gagal: HTTP ${postRes.status}`);
  const payload = await postRes.text();
  const parsed = parseStreamSources(payload);
  return { epUrl, usedServer: server || 'kuramadrive', payload, ...parsed };
}

/**
 * Resolve playable stream sources for an episode via Kuramanime's HTTP
 * handshake (no browser needed).
 *
 * @param {{ id: string|number, slug: string, episode: string|number, server?: string }} ref
 * @returns {Promise<{ url: string, sources: Array<{quality:string,url:string}>, hls: string|null, server: string, title: string|null, cached: boolean }>}
 */
export async function resolveStream({ id, slug, episode, server = null }) {
  if (!id || !slug || !episode) throw new Error('Anime id, slug, and episode are required.');

  const key = `${id}:${slug}:${episode}:${server || 'kuramadrive'}`;
  const hit = getCached(key);
  if (hit) return { ...hit, cached: true };
  if (inflight.has(key)) return inflight.get(key);

  const task = (async () => {
    const { fetcher } = createScopedFetcher();
    let attempt = await handshake(id, slug, episode, server, fetcher);
    // Fallback: if chosen server has no sources, try the other known servers.
    if (attempt.sources.length === 0 && !attempt.hls) {
      for (const srv of ['kuramadrive', 'mega', 'doodstream', 'filemoon']) {
        if (srv === attempt.usedServer) continue;
        try {
          const alt = await handshake(id, slug, episode, srv, fetcher);
          if (alt.sources.length || alt.hls) {
            attempt = alt;
            break;
          }
        } catch {
          /* try next */
        }
      }
    }
    if (attempt.sources.length === 0 && !attempt.hls) {
      throw new Error('Video stream tidak dapat diekstrak dari server manapun.');
    }

    const result = {
      url: attempt.hls || attempt.sources[0]?.url,
      sources: attempt.sources,
      hls: attempt.hls,
      server: attempt.usedServer,
      title: null,
      episodeUrl: attempt.epUrl,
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

export async function closeStreamResolver() {
  // Kept for API compatibility with previous browser-based resolver.
}

export function __resetStreamCache() {
  streamCache.clear();
  envCache.value = null;
}
