import fs from 'node:fs';
import { ProxyAgent, fetch as undiciFetch } from 'undici';

const ENV_SINGLE = 'SCRAPER_PROXY_URL';
const ENV_LIST = 'SCRAPER_PROXY_URLS';
const ENV_FILE = 'SCRAPER_PROXY_LIST_FILE';

let pool = null;
let cursor = 0;

function normalizeProxy(raw) {
  const value = String(raw || '').trim();
  if (!value || value.startsWith('#')) return null;

  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `http://${value}`;
  const parsed = new URL(withScheme);
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`Unsupported proxy protocol: ${parsed.protocol}`);
  }
  if (!parsed.hostname) throw new Error('Proxy hostname is required');

  const port = parsed.port || (parsed.protocol === 'https:' ? '443' : '80');
  return {
    url: parsed.toString(),
    label: `${parsed.hostname}:${port}`,
    agent: null,
  };
}

function loadPool() {
  if (pool) return pool;

  const values = [];
  const single = process.env[ENV_SINGLE];
  const list = process.env[ENV_LIST];
  const file = process.env[ENV_FILE];

  if (single) values.push(single);
  if (list) values.push(...list.split(/[\n,]/));
  if (file) {
    const content = fs.readFileSync(file, 'utf8');
    values.push(...content.split(/\r?\n/));
  }

  const loaded = [];
  const seen = new Set();
  for (const value of values) {
    try {
      const proxy = normalizeProxy(value);
      if (!proxy || seen.has(proxy.url)) continue;
      seen.add(proxy.url);
      loaded.push(proxy);
    } catch {
      // Ignore invalid or commented proxy lines.
    }
  }

  pool = loaded;
  return pool;
}

function getAgent(proxy) {
  if (!proxy.agent) {
    proxy.agent = new ProxyAgent({
      uri: proxy.url,
      connections: 2,
      pipelining: 1,
    });
  }
  return proxy.agent;
}

function pickProxy() {
  const proxies = loadPool();
  if (proxies.length === 0) return null;
  const proxy = proxies[cursor % proxies.length];
  cursor += 1;
  return proxy;
}

function sanitizeError(error) {
  return String(error?.message || error).replace(/\/\/[^/@\s]+@/g, '//***@');
}

export function isProxyEnabled() {
  return loadPool().length > 0;
}

export function createScopedFetcher() {
  const proxy = pickProxy();
  if (!proxy) {
    return { fetcher: fetch, proxy: null };
  }

  const agent = getAgent(proxy);
  return {
    proxy: proxy.label,
    fetcher: async (url, options = {}) => {
      try {
        return await undiciFetch(url, { ...options, dispatcher: agent });
      } catch (error) {
        const wrapped = new Error(`Proxy ${proxy.label} request failed: ${sanitizeError(error)}`);
        wrapped.cause = error;
        throw wrapped;
      }
    },
  };
}

export async function fetchWithProxy(url, options = {}) {
  return createScopedFetcher().fetcher(url, options);
}
