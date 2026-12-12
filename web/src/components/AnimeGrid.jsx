import Link from 'next/link';
import AnimeCard from './AnimeCard';

export function AnimeGridSkeleton({ count = 18 }) {
  return (
    <div
      role="status"
      aria-label="Memuat daftar anime"
      className="space-y-4"
    >
      <p className="font-mono text-xs text-[#A396C4]">Memuat...</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-7">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="space-y-2.5 animate-pulse">
            <div className="aspect-[2/3] w-full rounded-[14px] bg-[#1B1530] border border-[#292045]" />
            <div className="h-3.5 w-4/5 rounded-full bg-[#2A2247]" />
            <div className="h-3 w-1/2 rounded-full bg-[#1B1530]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AnimeGrid({
  items,
  emptyTitle = 'Tidak ada judul ditemukan.',
  emptyHint = 'Coba ubah filter atau kata kunci lain.',
  emptyActionHref = '/',
  emptyActionLabel = 'Kembali ke Beranda',
}) {
  if (!items || items.length === 0) {
    return (
      <div className="py-12 px-6 flex flex-col items-center justify-center text-center border border-[#322854] rounded-[14px] bg-[#151126]">
        <img
          src="/art/empty-cinema.svg"
          alt=""
          aria-hidden="true"
          width={280}
          height={156}
          className="w-60 sm:w-72 h-auto mb-5 rounded-[14px]"
        />
        <p className="font-display text-base text-[#F4F0FC] font-semibold">{emptyTitle}</p>
        <p className="text-xs text-[#C6BCE0] mt-1.5 max-w-md">{emptyHint}</p>
        {emptyActionHref && (
          <Link
            href={emptyActionHref}
            className="mt-5 inline-flex items-center min-h-[44px] px-4 rounded-[14px] bg-[#F4F0FC] text-[#0B0914] text-xs font-semibold hover:bg-white transition-colors"
          >
            {emptyActionLabel}
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-7">
      {items.map((anime, idx) => (
        <AnimeCard key={`${anime.anime_id || idx}-${anime.slug}`} anime={anime} />
      ))}
    </div>
  );
}
