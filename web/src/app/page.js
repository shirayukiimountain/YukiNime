import Link from 'next/link';
import { getHomeData, getScheduleData } from '@/lib/scraper';
import { getActiveProvider } from '@/lib/provider-server';
import HeroSpotlight from '@/components/HeroSpotlight';
import InazumaBentoStrip from '@/components/InazumaBentoStrip';
import AnimeCard from '@/components/AnimeCard';
import ContinueWatchingRail from '@/components/ContinueWatchingRail';
import TodayScheduleStrip from '@/components/TodayScheduleStrip';

export const dynamic = 'force-dynamic';

const JAKARTA_DAY_MAP = {
  Mon: { key: 'monday', label: 'Senin' },
  Tue: { key: 'tuesday', label: 'Selasa' },
  Wed: { key: 'wednesday', label: 'Rabu' },
  Thu: { key: 'thursday', label: 'Kamis' },
  Fri: { key: 'friday', label: 'Jumat' },
  Sat: { key: 'saturday', label: 'Sabtu' },
  Sun: { key: 'sunday', label: 'Minggu' },
};

function getTodayJakarta() {
  const shortDay = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date());
  return JAKARTA_DAY_MAP[shortDay] || { key: 'monday', label: 'Senin' };
}

function SectionHeader({ index, title, href, linkLabel = 'Lihat semua' }) {
  return (
    <div className="flex items-end justify-between gap-4 pb-3 border-b border-[#2C234B]">
      <div className="flex items-baseline gap-3 min-w-0">
        <span className="font-mono text-xs text-[#C4B0FF] tabular-nums shrink-0">{index}</span>
        <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F4F0FC]">
          {title}
        </h2>
      </div>
      {href && (
        <Link
          href={href}
          className="shrink-0 px-3.5 py-1.5 rounded-full bg-[#1B1530] border border-[#3E3266] hover:border-[#8C6BF2] font-mono text-xs text-[#C6BCE0] hover:text-[#F4F0FC] transition-colors"
        >
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

export default async function HomePage({ searchParams }) {
  const sp = await searchParams;
  const provider = await getActiveProvider(sp?.provider);
  const isAnichin = provider === 'anichin';
  const today = getTodayJakarta();
  const [result, todaySchedule] = await Promise.all([
    getHomeData({ provider }),
    getScheduleData({ provider, day: today.key, page: 1 }).catch(() => null),
  ]);

  const { hero, ongoing, finished, movies, top_season: topSeason } = result.data;
  const [featuredOngoing, ...restOngoing] = ongoing || [];

  const artworkItems = (topSeason?.length >= 3 ? topSeason : ongoing || []).slice(0, 3);
  const suggestedQueries = [
    ...(topSeason || []).map((i) => i.title),
    ...(ongoing || []).map((i) => i.title),
  ]
    .filter(Boolean)
    .slice(0, 6);

  return (
    <div className="space-y-12">
      <HeroSpotlight key={provider} items={hero} />

      {/* Genshin-inspired 3-column Inazuma Bento Strip */}
      <InazumaBentoStrip
        provider={provider}
        artworkItems={artworkItems}
        suggestedQueries={suggestedQueries}
      />

      {/* Client-only Continue Watching strip (hidden when user has no history) */}
      <ContinueWatchingRail />

      {/* Today's scheduled releases strip */}
      {todaySchedule?.data?.length > 0 && (
        <TodayScheduleStrip
          dayKey={today.key}
          dayLabel={today.label}
          items={todaySchedule.data}
        />
      )}

      {/* 01: Asymmetric Ongoing Feature + Poster Grid */}
      {ongoing?.length > 0 && (
        <section aria-label="Sedang Tayang" className="space-y-5">
          <SectionHeader
            index="01"
            title={isAnichin ? 'Episode Terbaru' : 'Sedang Tayang'}
            href="/catalog/ongoing"
            linkLabel="Lihat semua"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {featuredOngoing && (
              <div className="lg:col-span-5">
                <AnimeCard anime={featuredOngoing} variant="featured-ongoing" />
              </div>
            )}

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-5 gap-4">
              {restOngoing.slice(0, 5).map((anime, idx) => (
                <AnimeCard key={`${anime.anime_id || idx}-${anime.slug}`} anime={anime} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 02: Horizontal Ranked Editorial Leaderboard */}
      {topSeason?.length > 0 && (
        <section aria-label="Top Musim Ini" className="space-y-5">
          <SectionHeader
            index="02"
            title={isAnichin ? 'Populer Minggu Ini' : 'Top Musim Ini'}
            href="/catalog/ongoing?order=most_viewed"
            linkLabel="Lihat semua"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[#322854] rounded-[22px] bg-[#151126] divide-y sm:divide-y-0 sm:divide-x divide-[#2C234B] overflow-hidden">
            {topSeason.map((item) => {
              const href =
                item.anime_id && item.slug
                  ? `/anime/${item.anime_id}/${encodeURIComponent(item.slug)}`
                  : '/';
              return (
                <Link
                  key={`${item.rank}-${item.slug}`}
                  href={href}
                  className="group p-4 flex sm:flex-col justify-between gap-4 hover:bg-[#1F1936] transition-colors"
                >
                  <div className="flex items-start justify-between gap-3 w-full">
                    <span className="font-display text-3xl sm:text-4xl font-bold leading-none text-[#4B3D78] group-hover:text-[#C4B0FF] tabular-nums transition-colors">
                      {String(item.rank).padStart(2, '0')}
                    </span>

                    <div className="w-14 h-20 rounded-[12px] overflow-hidden bg-[#1B1530] border border-[#322854] shrink-0">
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
                  </div>

                  <div className="space-y-1.5 min-w-0 flex-1 sm:flex-initial">
                    <h3 className="text-sm font-semibold text-[#F4F0FC] group-hover:text-white line-clamp-2 leading-snug">
                      {item.title}
                    </h3>
                    {typeof item.rating === 'number' && (
                      <p className="font-mono text-xs text-[#F4C462] tabular-nums">
                        ★ {item.rating.toFixed(2)}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 03: Clean 6-Column Archive Grid (Finished) */}
      {finished?.length > 0 && (
        <section aria-label="Selesai Tayang" className="space-y-5">
          <SectionHeader
            index="03"
            title={isAnichin ? 'Rekomendasi' : 'Selesai Tayang'}
            href="/catalog/finished"
            linkLabel="Lihat semua"
          />

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-x-4 gap-y-7">
            {finished.map((anime, idx) => (
              <AnimeCard key={`${anime.anime_id || idx}-${anime.slug}`} anime={anime} />
            ))}
          </div>
        </section>
      )}

      {/* 04: Movie Shelf */}
      {movies?.length > 0 && (
        <section aria-label="Movie" className="space-y-5">
          <SectionHeader
            index="04"
            title="Movie Terbaru"
            href="/catalog/movie"
            linkLabel="Lihat semua"
          />

          {isAnichin ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-x-4 gap-y-7">
              {movies.slice(0, 5).map((anime, idx) => (
                <AnimeCard key={`${anime.anime_id || idx}-${anime.slug}`} anime={anime} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {movies.map((anime, idx) => (
                <AnimeCard
                  key={`${anime.anime_id || idx}-${anime.slug}`}
                  anime={anime}
                  variant="widescreen"
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
