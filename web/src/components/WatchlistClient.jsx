'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Play, Trash2, X } from 'lucide-react';
import PageHeaderBanner from '@/components/PageHeaderBanner';
import {
  clearWatchHistory,
  getContinueWatching,
  getWatchlist,
  removeWatchHistory,
  subscribeStorage,
  toggleWatchlist,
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

export default function WatchlistClient() {
  const [mounted, setMounted] = useState(false);
  const [watchlist, setWatchlist] = useState([]);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    function sync() {
      setWatchlist(getWatchlist());
      setHistory(getContinueWatching());
    }
    sync();
    setMounted(true);
    return subscribeStorage(sync);
  }, []);

  return (
    <div className="space-y-12">
      {/* Saved Watchlist */}
      <section className="space-y-5">
        <PageHeaderBanner
          title="Daftar Saya"
          subtitle={
            mounted
              ? `${watchlist.length} tersimpan · ${history.length} riwayat`
              : 'Memuat...'
          }
        />

        {!mounted ? (
          <div
            role="status"
            className="py-12 px-6 border border-[#322854] rounded-[14px] bg-[#151126] font-mono text-xs text-[#A396C4] text-center"
          >
            Memuat daftar tersimpan...
          </div>
        ) : watchlist.length === 0 ? (
          <div className="py-12 px-6 border border-[#322854] rounded-[14px] bg-[#151126] text-center flex flex-col items-center space-y-2">
            <img
              src="/art/empty-cinema.svg"
              alt=""
              aria-hidden="true"
              width={260}
              height={145}
              className="w-56 sm:w-64 h-auto mb-3 rounded-[14px]"
            />
            <p className="font-display text-base font-semibold text-[#F4F0FC]">
              Daftar masih kosong
            </p>
            <p className="text-xs text-[#C6BCE0] max-w-md mx-auto">
              Klik Simpan di halaman anime atau donghua untuk memasukkannya ke sini.
            </p>
            <div className="pt-3">
              <Link
                href="/catalog/ongoing"
                className="inline-flex items-center min-h-[44px] px-4 rounded-[14px] bg-[#6D4BD6] hover:bg-[#8C6BF2] text-white text-xs font-semibold transition-colors"
              >
                Lihat Ongoing
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-7">
            {watchlist.map((anime) => (
              <div key={`${anime.anime_id}:${anime.slug}`} className="group relative">
                <Link
                  href={`/anime/${anime.anime_id}/${encodeURIComponent(anime.slug)}`}
                  className="block"
                >
                  <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[14px] bg-[#1B1530] border border-[#322854] group-hover:border-[#7E66C4] transition-colors">
                    {anime.poster ? (
                      <img
                        src={anime.poster}
                        alt={anime.title}
                        width={240}
                        height={360}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <img
                        src="/art/poster-fallback.svg"
                        alt={anime.title}
                        width={240}
                        height={360}
                        className="h-full w-full object-cover"
                      />
                    )}
                    {typeof anime.rating === 'number' && (
                      <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded-full bg-[#0B0914]/90 border border-[#4B3D78] font-mono text-[10.5px] text-[#F4C462] tabular-nums">
                        ★ {anime.rating.toFixed(2)}
                      </span>
                    )}
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-full bg-[#0B0914]/90 border border-[#4B3D78] font-mono text-[9.5px] text-[#C6BCE0] uppercase">
                      {anime.anime_id === 'anichin' ? 'Anichin' : 'Kuramanime'}
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-[13.5px] font-medium text-[#F4F0FC] line-clamp-2 leading-snug">
                    {anime.title}
                  </h2>
                </Link>

                <button
                  type="button"
                  onClick={() => toggleWatchlist(anime)}
                  aria-label={`Hapus ${anime.title} dari daftar`}
                  title="Hapus dari daftar"
                  className="absolute top-2 right-2 w-8 h-8 rounded-[14px] bg-[#0B0914]/90 border border-[#4B3D78] flex items-center justify-center text-[#C6BCE0] hover:text-white hover:border-[#8C6BF2] transition-colors"
                >
                  <X aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Watch History */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4 pb-3 border-b border-[#322854]">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#F4F0FC]">
              Riwayat Tontonan
            </h2>
            <p className="text-xs text-[#A396C4] mt-0.5 font-mono tabular-nums">
              {history.length} episode terakhir yang diputar
            </p>
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={clearWatchHistory}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[14px] bg-[#1B1530] border border-[#4B3D78] text-xs text-[#C6BCE0] hover:text-[#F4F0FC] hover:border-[#8C6BF2] transition-colors"
            >
              <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
              Bersihkan riwayat
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="py-10 px-6 border border-[#322854] rounded-[14px] bg-[#151126] text-center space-y-1.5">
            <Clock aria-hidden="true" className="w-6 h-6 text-[#A396C4] mx-auto" />
            <p className="text-sm font-medium text-[#F4F0FC]">Belum ada riwayat putar</p>
            <p className="text-xs text-[#C6BCE0]">
              Episode yang kamu tonton akan muncul di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {history.map((item) => {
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
                    <div className="relative w-16 h-22 shrink-0 rounded-[10px] overflow-hidden bg-[#151126] border border-[#322854]">
                      {item.poster ? (
                        <img
                          src={item.poster}
                          alt={item.title}
                          width={64}
                          height={88}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <img
                          src="/art/poster-fallback.svg"
                          alt={item.title}
                          width={64}
                          height={88}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 pr-6 flex flex-col justify-between">
                      <div>
                        <span className="font-mono text-[10.5px] text-[#C4B0FF]">
                          EPISODE {item.episode} · {item.anime_id === 'anichin' ? 'ANICHIN' : 'KURAMANIME'}
                        </span>
                        <h3 className="text-sm font-semibold text-[#F4F0FC] line-clamp-2 leading-snug mt-0.5">
                          {item.title}
                        </h3>
                      </div>

                      <div className="space-y-1.5 pt-2">
                        <div className="flex items-center justify-between font-mono text-[10.5px] text-[#A396C4] tabular-nums">
                          <span className="inline-flex items-center gap-1 text-[#F4F0FC]">
                            <Play aria-hidden="true" className="w-2.5 h-2.5 fill-current" />
                            Lanjut {formatClock(item.currentTime)}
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
                    aria-label={`Hapus riwayat ${item.title}`}
                    className="absolute top-2.5 right-2.5 w-7 h-7 rounded-[10px] flex items-center justify-center text-[#A396C4] hover:text-white hover:bg-[#292045]"
                  >
                    <X aria-hidden="true" className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
