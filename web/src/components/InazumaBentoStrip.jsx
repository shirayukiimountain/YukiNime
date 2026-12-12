'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Search } from 'lucide-react';
import { getRecentSearches, subscribeStorage } from '@/lib/storage';
import { CHARACTER_SLOTS } from '@/lib/character-slots';

const SEARCH_PILL_TONES = [
  'bg-[#5A468E] hover:bg-[#6A53A6] border-[#7860B8]',
  'bg-[#5B456F] hover:bg-[#6D5285] border-[#7B6094]',
  'bg-[#6A4B7B] hover:bg-[#7D5A91] border-[#8B68A1]',
  'bg-[#4A378A] hover:bg-[#5943A3] border-[#6A52BD]',
];

export default function InazumaBentoStrip({
  provider = 'kuramanime',
  artworkItems = [],
  suggestedQueries = [],
}) {
  const [recentSearches, setRecentSearches] = useState([]);
  const [topChibiIdx, setTopChibiIdx] = useState(0);
  const [bottomChibiIdx, setBottomChibiIdx] = useState(1);

  const gallery = CHARACTER_SLOTS.chibiGallery || [];
  const topChibi = gallery[topChibiIdx] || {
    src: CHARACTER_SLOTS.chibiTop,
    alt: CHARACTER_SLOTS.chibiTopAlt,
  };
  const bottomChibi = gallery[bottomChibiIdx] || {
    src: CHARACTER_SLOTS.chibiBottom,
    alt: CHARACTER_SLOTS.chibiBottomAlt,
  };

  useEffect(() => {
    function sync() {
      setRecentSearches(getRecentSearches());
    }
    sync();
    return subscribeStorage(sync);
  }, []);

  const searchPills = [];
  const seenQ = new Set();
  for (const q of [...recentSearches, ...suggestedQueries]) {
    const clean = String(q || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seenQ.has(key)) continue;
    seenQ.add(key);
    searchPills.push(clean);
    if (searchPills.length >= 4) break;
  }

  const featuredThree = artworkItems.slice(0, 3);

  return (
    <section
      aria-label="Akses cepat YUKIANIME"
      className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
    >
      {/* 1. Sorotan 3-Poster Squircle Shelf + Lihat Semua Pill (5 cols) */}
      <div className="lg:col-span-5 min-w-0 flex flex-col justify-between gap-3.5 h-full">
        <div className="flex items-center justify-between h-7">
          <Link
            href="/catalog/ongoing"
            className="inline-flex items-center gap-1 font-display text-lg font-bold text-[#F4F0FC] hover:text-[#C4B0FF] transition-colors"
          >
            Sorotan
            <ChevronRight aria-hidden="true" className="w-5 h-5 text-[#C4B0FF]" />
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-3 flex-1">
          {featuredThree.map((anime, idx) => {
            const href =
              anime.anime_id && anime.slug
                ? `/anime/${anime.anime_id}/${encodeURIComponent(anime.slug)}`
                : '/catalog/ongoing';
            return (
              <Link
                key={`${anime.anime_id || idx}-${anime.slug}`}
                href={href}
                className="group relative aspect-[3/4] rounded-[20px] overflow-hidden border border-[#3E3266] bg-[#151126] hover:border-[#8C6BF2] transition-colors block"
              >
                <img
                  src={anime.poster || '/art/poster-fallback.svg'}
                  alt={anime.title}
                  width={200}
                  height={266}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0914]/92 via-[#0B0914]/20 to-transparent"
                />
                {typeof anime.rating === 'number' && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#0B0914]/85 border border-[#4B3D78] font-mono text-[10px] text-[#F4C462] tabular-nums">
                    ★ {anime.rating.toFixed(1)}
                  </span>
                )}
                <p className="absolute bottom-2.5 inset-x-2.5 text-[11.5px] font-semibold text-[#F4F0FC] line-clamp-2 leading-snug">
                  {anime.title}
                </p>
              </Link>
            );
          })}
        </div>

        <Link
          href="/catalog/ongoing"
          className="inline-flex items-center justify-center min-h-[44px] w-full rounded-full border-2 border-[#7E66C4] bg-[#241B42] hover:bg-[#312559] font-display text-sm font-bold text-[#F4F0FC] transition-colors"
        >
          Lihat Semua
        </Link>
      </div>

      {/* 2. Stacked Recent / Popular Search Pills (5 cols) */}
      <div className="lg:col-span-5 min-w-0 flex flex-col gap-3.5 h-full">
        <h2 className="font-display text-lg font-bold text-[#F4F0FC] h-7 flex items-center">
          {recentSearches.length > 0 ? 'Pencarian Terakhir' : 'Pencarian Populer'}
        </h2>

        <div className="flex-1 min-w-0 grid grid-rows-4 gap-3">
          {searchPills.map((term, idx) => (
            <Link
              key={`${term}-${idx}`}
              href={`/search?q=${encodeURIComponent(term)}&provider=${provider}`}
              className={`group flex items-center gap-3.5 min-w-0 w-full overflow-hidden min-h-[52px] h-full px-5 rounded-full border text-white transition-colors ${
                SEARCH_PILL_TONES[idx % SEARCH_PILL_TONES.length]
              }`}
            >
              <Search
                aria-hidden="true"
                className="w-4 h-4 shrink-0 text-[#F4F0FC]/90 group-hover:scale-110 transition-transform"
              />
              <span className="min-w-0 flex-1 text-sm font-semibold truncate">{term}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* 3. Two Stacked Chibi Sticker Squircles stretched flush to column bottom (2 cols) */}
      <div className="lg:col-span-2 min-w-0 grid grid-cols-2 lg:grid-cols-1 lg:grid-rows-2 gap-3.5 h-full">
        <button
          type="button"
          onClick={() => gallery.length > 1 && setTopChibiIdx((i) => (i + 1) % gallery.length)}
          title="Klik untuk ganti ekspresi chibi"
          className="group relative aspect-square lg:aspect-auto h-full min-h-[136px] rounded-[24px] overflow-hidden border border-[#564391] bg-gradient-to-br from-[#3B2D68] to-[#1E1736] hover:border-[#C4B0FF] flex items-center justify-center p-2 transition-colors"
        >
          <img
            src={topChibi.src}
            alt={topChibi.alt}
            width={180}
            height={180}
            loading="lazy"
            className="h-full max-h-[148px] w-full object-contain drop-shadow-[0_8px_16px_rgba(11,9,20,0.65)] transition-transform duration-200 group-hover:scale-105"
          />
        </button>
        <button
          type="button"
          onClick={() => gallery.length > 1 && setBottomChibiIdx((i) => (i + 1) % gallery.length)}
          title="Klik untuk ganti ekspresi chibi"
          className="group relative aspect-square lg:aspect-auto h-full min-h-[136px] rounded-[24px] overflow-hidden border border-[#5C457A] bg-gradient-to-br from-[#473366] to-[#211738] hover:border-[#C4B0FF] flex items-center justify-center p-2 transition-colors"
        >
          <img
            src={bottomChibi.src}
            alt={bottomChibi.alt}
            width={180}
            height={180}
            loading="lazy"
            className="h-full max-h-[148px] w-full object-contain drop-shadow-[0_8px_16px_rgba(11,9,20,0.65)] transition-transform duration-200 group-hover:scale-105"
          />
        </button>
      </div>
    </section>
  );
}
