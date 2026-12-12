'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Search, X } from 'lucide-react';
import { PROVIDERS, normalizeProvider } from '@/lib/providers';
import { saveRecentSearch } from '@/lib/storage';

export default function SearchPalette({ open, onClose, provider = 'kuramanime' }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const [searchProvider, setSearchProvider] = useState(normalizeProvider(provider));
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'done' | 'error'
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setSearchProvider(normalizeProvider(provider));
  }, [provider, open]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setStatus('idle');
      setActiveIndex(0);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus('loading');
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&page=1&provider=${encodeURIComponent(searchProvider)}`,
          {
            signal: controller.signal,
          }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload = await res.json();
        setResults((payload.data || []).slice(0, 6));
        setActiveIndex(0);
        setStatus('done');
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setResults([]);
        setStatus('error');
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open, searchProvider]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const trimmed = query.trim();
  const totalSelectable = results.length + (trimmed ? 1 : 0);

  function goToAnime(item) {
    if (trimmed.length >= 2) saveRecentSearch(trimmed);
    onClose();
    setQuery('');
    router.push(`/anime/${item.anime_id}/${encodeURIComponent(item.slug)}`);
  }

  function goToFullSearch() {
    if (!trimmed) return;
    saveRecentSearch(trimmed);
    onClose();
    setQuery('');
    router.push(`/search?q=${encodeURIComponent(trimmed)}&provider=${encodeURIComponent(searchProvider)}`);
  }

  function handleInputKeyDown(e) {
    if (e.key === 'ArrowDown' && totalSelectable > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % totalSelectable);
    } else if (e.key === 'ArrowUp' && totalSelectable > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + totalSelectable) % totalSelectable);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex < results.length && results[activeIndex]) {
        goToAnime(results[activeIndex]);
      } else if (trimmed) {
        goToFullSearch();
      }
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian cepat anime"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4"
    >
      {/* Solid dark scrim (no extra blur per R-10 dose cap) */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#070510]/82"
      />

      <div className="relative z-10 w-full max-w-xl rounded-[22px] bg-[#151126] border border-[#4B3D78] shadow-2xl overflow-hidden">
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 border-b border-[#2C234B]">
          <Search aria-hidden="true" className="w-4 h-4 text-[#C4B0FF] shrink-0" />
          <label htmlFor="palette-search-input" className="sr-only">
            Cari judul anime
          </label>
          <input
            id="palette-search-input"
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Cari judul..."
            className="w-full h-13 bg-transparent text-sm text-[#F4F0FC] placeholder:text-[#A396C4] focus:outline-none"
          />
          {status === 'loading' && (
            <Loader2 aria-hidden="true" className="w-4 h-4 text-[#8C6BF2] animate-spin shrink-0" />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pencarian"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#A396C4] hover:text-[#F4F0FC] hover:bg-[#241C3D] shrink-0"
          >
            <X aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>

        {/* Provider Quick Toggle inside Search Palette */}
        <div className="px-4 py-2 border-b border-[#2C234B] bg-[#110D1F] flex items-center justify-between gap-2">
          <span className="font-mono text-[10.5px] text-[#A396C4]">SUMBER PENCARIAN</span>
          <div role="group" aria-label="Filter provider pencarian" className="inline-flex gap-1.5">
            {PROVIDERS.map((p) => {
              const active = searchProvider === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSearchProvider(p.id)}
                  aria-pressed={active}
                  className={`px-3 py-1 rounded-full font-mono text-[10.5px] border transition-colors ${
                    active
                      ? 'bg-[#6D4BD6] border-[#8C6BF2] text-white font-semibold'
                      : 'bg-[#1A1430] border-[#322854] text-[#C6BCE0] hover:text-[#F4F0FC]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Body */}
        <div className="max-h-[420px] overflow-y-auto divide-y divide-[#292045]">
          {status === 'idle' && (
            <div className="p-5 text-xs text-[#A396C4] flex items-center justify-between">
              <span>Ketik minimal 2 huruf untuk mulai mencari.</span>
              <span className="font-mono hidden sm:inline">Esc untuk tutup</span>
            </div>
          )}

          {status === 'error' && (
            <div role="alert" className="p-5 text-xs text-[#C4B0FF]">
              Gagal memuat hasil pencarian. Tekan Enter untuk membuka halaman pencarian penuh.
            </div>
          )}

          {status === 'done' && results.length === 0 && (
            <div className="p-6 text-center space-y-1">
              <p className="text-sm font-medium text-[#F4F0FC]">
                Tidak ada hasil untuk &ldquo;{trimmed}&rdquo;
              </p>
              <p className="text-xs text-[#A396C4]">
                Coba kata kunci yang lebih pendek atau periksa ejaan judul.
              </p>
            </div>
          )}

          {results.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`${item.anime_id}-${item.slug}`}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => goToAnime(item)}
                className={`w-full text-left px-4 py-2.5 flex items-center gap-3.5 transition-colors ${
                  isActive ? 'bg-[#2A2247]' : 'hover:bg-[#1E1736]'
                }`}
              >
                <div className="w-10 h-14 rounded-[8px] overflow-hidden bg-[#1B1530] border border-[#322854] shrink-0">
                  {item.poster ? (
                    <img
                      src={item.poster}
                      alt={item.title}
                      width={40}
                      height={56}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src="/art/poster-fallback.svg"
                      alt={item.title}
                      width={40}
                      height={56}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#F4F0FC] line-clamp-1">
                    {item.title}
                  </p>
                  <p className="font-mono text-[11px] text-[#A396C4] mt-0.5">
                    {[
                      item.type,
                      item.quality,
                      item.episode,
                      typeof item.rating === 'number' ? `★ ${item.rating.toFixed(2)}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>

                {isActive && (
                  <span className="font-mono text-[10px] text-[#C4B0FF] shrink-0">Enter</span>
                )}
              </button>
            );
          })}

          {trimmed && (
            <button
              type="button"
              onMouseEnter={() => setActiveIndex(results.length)}
              onClick={goToFullSearch}
              className={`w-full text-left px-4 py-3 flex items-center justify-between text-xs font-mono transition-colors ${
                activeIndex === results.length
                  ? 'bg-[#2A2247] text-[#F4F0FC]'
                  : 'text-[#C6BCE0] hover:bg-[#1E1736]'
              }`}
            >
              <span>Lihat semua hasil untuk &ldquo;{trimmed}&rdquo;</span>
              <span className="text-[#C4B0FF]">Buka halaman</span>
            </button>
          )}
        </div>

        {/* Footer keyboard legend */}
        <div className="hidden sm:flex items-center justify-between px-4 py-2 bg-[#1B1530] border-t border-[#322854] font-mono text-[10.5px] text-[#A396C4]">
          <span>↑↓ pilih · Enter buka</span>
          <span>Esc tutup</span>
        </div>
      </div>
    </div>
  );
}
