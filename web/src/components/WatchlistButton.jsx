'use client';

import { useEffect, useState } from 'react';
import { Bookmark, Check } from 'lucide-react';
import { isInWatchlist, toggleWatchlist, subscribeStorage } from '@/lib/storage';

export default function WatchlistButton({ anime, fullWidth = false }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!anime?.anime_id) return;
    setSaved(isInWatchlist(anime.anime_id, anime.slug));
    return subscribeStorage(() => {
      setSaved(isInWatchlist(anime.anime_id, anime.slug));
    });
  }, [anime?.anime_id, anime?.slug]);

  function handleClick() {
    const next = toggleWatchlist(anime);
    setSaved(next);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={saved}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-[14px] border text-xs font-medium transition-colors ${
        fullWidth ? 'w-full' : ''
      } ${
        saved
          ? 'bg-[#F4F0FC] border-[#F4F0FC] text-[#0B0914] font-semibold hover:bg-white'
          : 'bg-[#1B1530] border-[#4B3D78] text-[#F4F0FC] hover:bg-[#2A2247] hover:border-[#7E66C4]'
      }`}
    >
      {saved ? (
        <>
          <Check aria-hidden="true" className="w-3.5 h-3.5" />
          Tersimpan di Daftar
        </>
      ) : (
        <>
          <Bookmark aria-hidden="true" className="w-3.5 h-3.5" />
          Simpan ke Daftar
        </>
      )}
    </button>
  );
}
