'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play, X } from 'lucide-react';
import {
  getContinueWatching,
  removeWatchHistory,
  subscribeStorage,
} from '@/lib/storage';

function formatClock(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export default function ContinueWatchingRail() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    setItems(getContinueWatching().slice(0, 6));
    return subscribeStorage(() => {
      setItems(getContinueWatching().slice(0, 6));
    });
  }, []);

  if (items.length === 0) return null;

  return (
    <section aria-label="Lanjutkan menonton" className="space-y-4">
      <div className="flex items-end justify-between gap-4 pb-2.5 border-b border-[#322854]">
        <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#F4F0FC]">
          Lanjutkan Menonton
        </h2>
        <Link
          href="/watchlist"
          className="font-mono text-xs text-[#C6BCE0] hover:text-[#F4F0FC] underline-offset-4 hover:underline"
        >
          Lihat semua
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {items.map((item) => {
          const pct =
            item.duration > 0
              ? Math.min(100, Math.round((item.currentTime / item.duration) * 100))
              : 0;
          return (
            <div
              key={`${item.anime_id}:${item.slug}-${item.episode}`}
              className="group relative rounded-[14px] border border-[#322854] bg-[#1B1530] hover:border-[#5E4D94] overflow-hidden transition-colors"
            >
              <Link
                href={`/anime/${item.anime_id}/${encodeURIComponent(item.slug)}/episode/${item.episode}`}
                className="flex gap-3 p-3"
              >
                <div className="relative w-14 h-20 shrink-0 rounded-[10px] overflow-hidden bg-[#151126] border border-[#322854]">
                  {item.poster ? (
                    <img
                      src={item.poster}
                      alt={item.title}
                      width={56}
                      height={80}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src="/art/poster-fallback.svg"
                      alt={item.title}
                      width={56}
                      height={80}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1 pr-6 flex flex-col justify-between">
                  <div>
                    <p className="font-mono text-[10.5px] text-[#C4B0FF] tabular-nums">
                      EPISODE {item.episode} · {item.anime_id === 'anichin' ? 'ANICHIN' : 'KURAMANIME'}
                    </p>
                    <h3 className="text-sm font-semibold text-[#F4F0FC] group-hover:text-white line-clamp-1 mt-0.5">
                      {item.title}
                    </h3>
                  </div>

                  <div className="space-y-1.5 pt-1.5">
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#A396C4] tabular-nums">
                      <span className="inline-flex items-center gap-1 text-[#F4F0FC]">
                        <Play aria-hidden="true" className="w-2.5 h-2.5 fill-current" />
                        {formatClock(item.currentTime)}
                      </span>
                      {item.duration > 0 && <span>{formatClock(item.duration)}</span>}
                    </div>
                    <div className="w-full h-1 rounded-full bg-[#322854] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(4, pct)}%` }}
                        className="h-full bg-[#8C6BF2]"
                      />
                    </div>
                  </div>
                </div>
              </Link>

              <button
                type="button"
                onClick={() => removeWatchHistory(item.anime_id, item.slug)}
                aria-label={`Hapus ${item.title} dari lanjutkan menonton`}
                className="absolute top-2.5 right-2.5 w-7 h-7 rounded-[10px] flex items-center justify-center text-[#A396C4] hover:text-white hover:bg-[#292045]"
              >
                <X aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
