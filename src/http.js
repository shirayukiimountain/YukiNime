import { CONFIG } from './config.js';
import { fetchWithProxy, isProxyEnabled } from './proxy.js';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function resolveUrl(href, base = CONFIG.baseUrl) {
  if (!href) return null;
  try {
    return new URL(href, base).toString();
  } catch {
    return null;
  }
}

export function parseAnimePathInfo(urlOrPath) {
  if (!urlOrPath) return { anime_id: null, slug: null, episode_number: null, anime_url: null };
  try {
    const u = new URL(urlOrPath, CONFIG.baseUrl);
    const match = u.pathname.match(/^\/anime\/(\d+)\/([^/]+)(?:\/episode\/([^/]+))?/);
    if (!match) {
      return { anime_id: null, slug: null, episode_number: null, anime_url: null };
    }
    const animeId = Number.parseInt(match[1], 10);
    const slug = match[2];
    const epRaw = match[3] || null;
    const epNum = epRaw && /^\d+(?:\.\d+)?$/.test(epRaw) ? Number(epRaw) : null;
    return {
      anime_id: Number.isInteger(animeId) ? animeId : null,
      slug,
      episode_number: epNum,
      anime_url: `${CONFIG.baseUrl}/anime/${match[1]}/${slug}`,
    };
  } catch {
    return { anime_id: null, slug: null, episode_number: null, anime_url: null };
  }
}

export async function fetchHtml(url, options = {}) {
  const {
    timeoutMs = CONFIG.requestTimeoutMs,
    retries = CONFIG.retryCount,
    retryDelayMs = CONFIG.retryDelayMs,
    headers: extraHeaders = {},
  } = options;

  let lastError = null;

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchWithProxy(url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': CONFIG.userAgent,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
          ...extraHeaders,
        },
      });

      const body = await response.text();
      if (!response.ok) {
        const cfMitigated = response.headers.get('cf-mitigated');
        const detail = cfMitigated
          ? `Cloudflare anti-bot challenge (${cfMitigated}) — HTTP ${response.status} for ${url}`
          : `HTTP ${response.status} for ${url}`;
        const err = new Error(detail);
        err.status = response.status;
        err.cfMitigated = cfMitigated || null;
        throw err;
      }

      return {
        url: response.url || url,
        status: response.status,
        html: body,
      };
    } catch (error) {
      lastError = error;
      const proxyChallengeRetryable = isProxyEnabled() && error?.status === 403;
      const nonRetryable =
        error?.status >= 400 &&
        error?.status < 500 &&
        error?.status !== 429 &&
        !proxyChallengeRetryable;
      if (nonRetryable || attempt === retries) {
        break;
      }
      await sleep(retryDelayMs * attempt);
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError;
}
