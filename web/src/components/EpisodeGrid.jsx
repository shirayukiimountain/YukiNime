'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowDownUp, Play, Search } from 'lucide-react';

export default function EpisodeGrid({
  animeId,
  slug,
  episodes = [],
  activeEpisode = null,
  compact = false,
}) {
  const [descending, setDescending] = useState(true);
  const [filterText, setFilterText] = useState('');

  if (!episodes || episodes.length === 0) {
    return (
      <p className="text-xs text-[#A396C4] py-4 px-3.5 rounded-[14px] bg-[#1B1530] border border-[#322854]">
        Belum ada episode yang tersedia untuk judul ini.
      </p>
    );
  }

  const ordered = descending ? [...episodes].reverse() : episodes;
  const trimmed = filterText.trim();
  const filtered = trimmed
    ? ordered.filter(
        (ep) =>
          String(ep.episode_number).includes(trimmed) ||
          String(ep.label || '').toLowerCase().includes(trimmed.toLowerCase())
      )
    : ordered;

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-mono text-xs text-[#C6BCE0]">DAFTAR EPISODE</h2>
          <span className="px-1.5 py-0.5 rounded-full bg-[#2A2247] border border-[#4B3D78] font-mono text-[10px] text-[#F4F0FC] tabular-nums">
            {episodes.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setDescending((v) => !v)}
          className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-[14px] bg-[#1B1530] border border-[#4B3D78] text-[11px] font-mono text-[#F4F0FC] hover:bg-[#2A2247]"
        >
          <ArrowDownUp aria-hidden="true" className="w-3 h-3" />
          {descending ? 'Terbaru' : 'Ep 1 dulu'}
        </button>
      </div>

      {episodes.length > 12 && (
        <div className="relative flex items-center">
          <label htmlFor={`ep-filter-${animeId}`} className="sr-only">
            Cari nomor episode
          </label>
          <Search
            aria-hidden="true"
            className="w-3.5 h-3.5 text-[#A396C4] absolute left-3 pointer-events-none"
          />
          <input
            id={`ep-filter-${animeId}`}
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Cari nomor episode..."
            className="w-full h-9 pl-8.5 pr-3 rounded-[14px] bg-[#1B1530] border border-[#4B3D78] text-xs text-[#F4F0FC] placeholder:text-[#A396C4] focus:border-[#8C6BF2]"
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-xs text-[#A396C4] py-4 text-center">
          Episode &ldquo;{trimmed}&rdquo; tidak ditemukan.
        </p>
      ) : (
        <div
          className={`grid gap-2 max-h-[420px] overflow-y-auto pr-1 ${
            compact
              ? 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-3'
              : 'grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9'
          }`}
        >
          {filtered.map((ep) => {
            const isCurrent =
              activeEpisode !== null && Number(activeEpisode) === ep.episode_number;
            return (
              <Link
                key={ep.episode_number}
                href={`/anime/${animeId}/${encodeURIComponent(slug)}/episode/${ep.episode_number}`}
                aria-current={isCurrent ? 'page' : undefined}
                className={`group flex items-center justify-center gap-1.5 min-h-[44px] rounded-[14px] border font-mono text-xs tabular-nums transition-colors ${
                  isCurrent
                    ? 'bg-[#6D4BD6] text-white border-[#8C6BF2] font-semibold'
                    : 'bg-[#1B1530] border-[#322854] text-[#F4F0FC] hover:border-[#7E66C4] hover:bg-[#2A2247]'
                }`}
              >
                <Play
                  aria-hidden="true"
                  className={`w-3 h-3 ${
                    isCurrent ? 'fill-current' : 'text-[#A396C4] group-hover:text-[#C4B0FF]'
                  }`}
                />
                <span>{ep.episode_number}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
