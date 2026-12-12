const HISTORY_KEY = 'yukianime:history:v1';
const WATCHLIST_KEY = 'yukianime:watchlist:v1';
const RECENT_SEARCH_KEY = 'yukianime:recent-searches:v1';
const STORAGE_EVENT = 'yukianime:storage-change';
const MAX_HISTORY = 16;
const MAX_RECENT_SEARCHES = 4;

function normalizeId(animeId) {
  return String(animeId ?? '').trim();
}

function makeItemKey(animeId, slug = '') {
  const id = normalizeId(animeId);
  if (id === 'anichin') {
    return `anichin:${String(slug || '').trim()}`;
  }
  return id;
}

function entryKey(item) {
  return makeItemKey(item?.anime_id, item?.slug);
}

function safeRead(key) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function safeWrite(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: { key } }));
  } catch {
    // ignore storage quota errors
  }
}

export function subscribeStorage(callback) {
  if (typeof window === 'undefined') return () => {};
  const onCustom = () => callback();
  const onNative = (e) => {
    if (e.key === HISTORY_KEY || e.key === WATCHLIST_KEY || e.key === RECENT_SEARCH_KEY) {
      callback();
    }
  };
  window.addEventListener(STORAGE_EVENT, onCustom);
  window.addEventListener('storage', onNative);
  return () => {
    window.removeEventListener(STORAGE_EVENT, onCustom);
    window.removeEventListener('storage', onNative);
  };
}

export function getContinueWatching() {
  return safeRead(HISTORY_KEY).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function getWatchProgress(animeId, episode, slug = '') {
  const targetKey = makeItemKey(animeId, slug);
  const epNum = Number(episode);
  const hit = safeRead(HISTORY_KEY).find(
    (item) => entryKey(item) === targetKey && Number(item.episode) === epNum
  );
  return hit || null;
}

export function saveWatchProgress({
  anime_id,
  slug,
  title,
  poster,
  episode,
  currentTime,
  duration,
}) {
  if (!anime_id || !slug || !episode) return;
  if (!Number.isFinite(currentTime) || currentTime < 2) return;

  const targetKey = makeItemKey(anime_id, slug);
  const list = safeRead(HISTORY_KEY).filter((item) => entryKey(item) !== targetKey);
  const idStr = normalizeId(anime_id);
  const provider = idStr === 'anichin' ? 'anichin' : 'kuramanime';

  const entry = {
    provider,
    anime_id: idStr,
    slug: String(slug),
    title: String(title || slug),
    poster: poster || null,
    episode: Number(episode),
    currentTime: Math.floor(currentTime),
    duration: Number.isFinite(duration) && duration > 0 ? Math.floor(duration) : 0,
    updatedAt: Date.now(),
  };

  safeWrite(HISTORY_KEY, [entry, ...list].slice(0, MAX_HISTORY));
}

export function removeWatchHistory(animeId, slug = '') {
  const targetKey = makeItemKey(animeId, slug);
  const next = safeRead(HISTORY_KEY).filter((item) => entryKey(item) !== targetKey);
  safeWrite(HISTORY_KEY, next);
}

export function clearWatchHistory() {
  safeWrite(HISTORY_KEY, []);
}

export function getWatchlist() {
  return safeRead(WATCHLIST_KEY).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
}

export function isInWatchlist(animeId, slug = '') {
  const targetKey = makeItemKey(animeId, slug);
  return safeRead(WATCHLIST_KEY).some((item) => entryKey(item) === targetKey);
}

export function toggleWatchlist(anime) {
  if (!anime?.anime_id || !anime?.slug) return false;
  const targetKey = makeItemKey(anime.anime_id, anime.slug);
  const list = safeRead(WATCHLIST_KEY);
  const exists = list.some((item) => entryKey(item) === targetKey);

  if (exists) {
    safeWrite(
      WATCHLIST_KEY,
      list.filter((item) => entryKey(item) !== targetKey)
    );
    return false;
  }

  const idStr = normalizeId(anime.anime_id);
  const entry = {
    provider: idStr === 'anichin' ? 'anichin' : 'kuramanime',
    anime_id: idStr,
    slug: String(anime.slug),
    title: String(anime.title || anime.slug),
    poster: anime.poster || null,
    type: anime.type || null,
    quality: anime.quality || null,
    rating: typeof anime.score === 'number' ? anime.score : anime.rating ?? null,
    savedAt: Date.now(),
  };
  safeWrite(WATCHLIST_KEY, [entry, ...list]);
  return true;
}

export function getRecentSearches() {
  return safeRead(RECENT_SEARCH_KEY)
    .filter((q) => typeof q === 'string' && q.trim().length >= 2)
    .slice(0, MAX_RECENT_SEARCHES);
}

export function saveRecentSearch(query) {
  const clean = String(query || '').trim();
  if (clean.length < 2) return;
  const list = getRecentSearches().filter((q) => q.toLowerCase() !== clean.toLowerCase());
  safeWrite(RECENT_SEARCH_KEY, [clean, ...list].slice(0, MAX_RECENT_SEARCHES));
}
