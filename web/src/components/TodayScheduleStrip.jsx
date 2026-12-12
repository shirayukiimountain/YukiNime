import Link from 'next/link';
import { Calendar } from 'lucide-react';

export default function TodayScheduleStrip({ dayKey, dayLabel, items = [] }) {
  if (!items || items.length === 0) return null;

  return (
    <section
      aria-label={`Anime tayang hari ${dayLabel}`}
      className="rounded-[22px] border border-[#322854] bg-[#151126] p-4 sm:p-5 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#2C234B]">
        <div className="flex items-center gap-2.5">
          <Calendar aria-hidden="true" className="w-4 h-4 text-[#C4B0FF]" />
          <h2 className="font-mono text-xs text-[#F4F0FC] font-medium">
            TAYANG HARI INI ({dayLabel.toUpperCase()})
          </h2>
          <span className="font-mono text-[11px] text-[#A396C4] tabular-nums">
            {items.length} judul
          </span>
        </div>

        <Link
          href={`/schedule?day=${encodeURIComponent(dayKey)}`}
          className="font-mono text-xs text-[#C6BCE0] hover:text-[#F4F0FC] underline-offset-4 hover:underline"
        >
          Jadwal lengkap
        </Link>
      </div>

      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
        {items.slice(0, 10).map((item, idx) => {
          const href =
            item.anime_id && item.slug
              ? `/anime/${item.anime_id}/${encodeURIComponent(item.slug)}`
              : '/schedule';
          return (
            <Link
              key={`${item.anime_id || idx}-${item.slug}`}
              href={href}
              className="group shrink-0 w-60 rounded-[16px] bg-[#1C1633] border border-[#322854] hover:border-[#7E66C4] p-2.5 flex items-center gap-3 transition-colors"
            >
              <div className="w-11 h-16 shrink-0 rounded-[10px] overflow-hidden bg-[#110D1F] border border-[#322854]">
                {item.poster ? (
                  <img
                    src={item.poster}
                    alt={item.title}
                    width={44}
                    height={64}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src="/art/poster-fallback.svg"
                    alt={item.title}
                    width={44}
                    height={64}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="text-xs font-semibold text-[#F4F0FC] group-hover:text-white line-clamp-2 leading-snug">
                  {item.title}
                </h3>
                {item.episode && (
                  <p className="font-mono text-[10.5px] text-[#C4B0FF] truncate">
                    {item.episode}
                  </p>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
