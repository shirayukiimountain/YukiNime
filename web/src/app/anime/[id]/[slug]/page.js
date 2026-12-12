import Link from 'next/link';
import {
  ArrowLeft,
  Play,
  Calendar,
  Clock,
  Tv,
  Globe,
  Building2,
  BookOpen,
  Shield,
  Users,
} from 'lucide-react';
import { getAnimeDetailData } from '@/lib/scraper';
import EpisodeGrid from '@/components/EpisodeGrid';
import WatchlistButton from '@/components/WatchlistButton';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id, slug } = await params;
  try {
    const res = await getAnimeDetailData({ id, slug });
    return {
      title: res.data?.title || slug,
      description: res.data?.synopsis || undefined,
    };
  } catch {
    return { title: slug };
  }
}

export default async function AnimeDetailPage({ params }) {
  const { id, slug } = await params;
  const result = await getAnimeDetailData({ id, slug });
  const anime = result.data;

  const latestEp = anime.episodes?.[anime.episodes.length - 1] || null;
  const firstEp = anime.episodes?.[0] || null;

  const detailCells = [
    { icon: Tv, label: 'Format', value: anime.type },
    { icon: Calendar, label: 'Musim', value: anime.season },
    { icon: Clock, label: 'Durasi', value: anime.duration },
    { icon: Globe, label: 'Negara', value: anime.country },
    { icon: BookOpen, label: 'Adaptasi', value: anime.source_material },
    {
      icon: Building2,
      label: 'Studio',
      value: anime.studios?.map((s) => s.name).join(', ') || null,
    },
    { icon: Calendar, label: 'Tayang', value: anime.aired },
    { icon: Shield, label: 'Rating Usia', value: anime.age_rating },
    { icon: Users, label: 'Peminat', value: anime.members },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 min-h-[40px] text-xs text-[#C6BCE0] hover:text-[#F4F0FC] transition-colors"
        >
          <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
          Kembali ke Beranda
        </Link>
        <span className="inline-flex items-center gap-2 font-mono text-xs text-[#A396C4] tabular-nums">
          <span className="px-2 py-0.5 rounded-full bg-[#1B1530] border border-[#4B3D78] text-[#C4B0FF] uppercase">
            {anime.anime_id === 'anichin' ? 'Anichin' : 'Kuramanime'}
          </span>
          {anime.anime_id === 'anichin' ? anime.slug : `#${anime.anime_id}`}
        </span>
      </div>

      {/* Atmospheric Editorial Header */}
      <div className="relative overflow-hidden rounded-[14px] border border-[#322854] bg-[#151126] p-5 sm:p-7">
        {anime.poster && (
          <>
            <img
              src={anime.poster}
              alt=""
              aria-hidden="true"
              width={1200}
              height={675}
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15 scale-105"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0914] via-[#0B0914]/92 to-[#0B0914]/75"
            />
          </>
        )}

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-[230px_minmax(0,1fr)] gap-7 items-start">
          {/* Poster + Watch CTAs */}
          <div className="space-y-3">
            <div className="relative aspect-[2/3] w-full max-w-[230px] mx-auto md:mx-0 overflow-hidden rounded-[14px] bg-[#1B1530] border border-[#4B3D78]">
              {anime.poster ? (
                <img
                  src={anime.poster}
                  alt={anime.title}
                  width={230}
                  height={345}
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <img
                  src="/art/poster-fallback.svg"
                  alt={anime.title}
                  width={230}
                  height={345}
                  fetchPriority="high"
                  className="h-full w-full object-cover"
                />
              )}
              {typeof anime.score === 'number' && (
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#0B0914]/90 border border-[#4B3D78] font-mono text-xs text-[#F4C462] tabular-nums">
                  ★ {anime.score.toFixed(2)}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2 max-w-[230px] mx-auto md:mx-0">
              {latestEp && (
                <Link
                  href={`/anime/${anime.anime_id}/${encodeURIComponent(anime.slug)}/episode/${latestEp.episode_number}`}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-[14px] bg-[#6D4BD6] hover:bg-[#8C6BF2] text-white text-xs font-semibold transition-colors"
                >
                  <Play aria-hidden="true" className="w-3.5 h-3.5 fill-current" />
                  Putar Terbaru ({latestEp.label})
                </Link>
              )}
              {firstEp && latestEp && firstEp.episode_number !== latestEp.episode_number && (
                <Link
                  href={`/anime/${anime.anime_id}/${encodeURIComponent(anime.slug)}/episode/${firstEp.episode_number}`}
                  className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-[14px] bg-[#1B1530] hover:bg-[#2A2247] border border-[#4B3D78] text-[#F4F0FC] text-xs font-medium transition-colors"
                >
                  Mulai dari {firstEp.label}
                </Link>
              )}
              <WatchlistButton anime={anime} fullWidth />
            </div>
          </div>

          {/* Editorial Title, Synopsis, Info */}
          <div className="min-w-0 space-y-6">
            <div className="space-y-2.5 pb-5 border-b border-[#322854]">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F0FC] leading-tight">
                {anime.title}
              </h1>

              {anime.alt_titles?.length > 0 && (
                <p className="text-xs text-[#A396C4]">{anime.alt_titles.join(' · ')}</p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px]">
                {anime.status && (
                  <span className="px-2 py-0.5 rounded-full bg-[#6D4BD6]/20 border border-[#8C6BF2]/50 text-[#F4F0FC]">
                    {anime.status}
                  </span>
                )}
                {anime.type && (
                  <span className="px-2 py-0.5 rounded-full bg-[#1B1530] border border-[#4B3D78] text-[#C6BCE0]">
                    {anime.type}
                  </span>
                )}
                {anime.quality && (
                  <span className="px-2 py-0.5 rounded-full bg-[#1B1530] border border-[#4B3D78] text-[#C6BCE0]">
                    {anime.quality}
                  </span>
                )}
                {anime.total_episodes && (
                  <span className="px-2 py-0.5 rounded-full bg-[#1B1530] border border-[#4B3D78] text-[#C6BCE0]">
                    {anime.total_episodes} episode
                  </span>
                )}
              </div>
            </div>

            {anime.synopsis && (
              <div className="space-y-2">
                <h2 className="font-mono text-xs text-[#A396C4]">SINOPSIS</h2>
                <p className="text-sm leading-relaxed text-[#DFD6F2] max-w-3xl">
                  {anime.synopsis}
                </p>
              </div>
            )}

            {(anime.genres?.length > 0 || anime.themes?.length > 0) && (
              <div className="flex flex-wrap items-center gap-2">
                {(anime.genres || []).map((g) => (
                  <Link
                    key={`g-${g.slug}`}
                    href={`/genre/${encodeURIComponent(g.slug)}?provider=${
                      anime.anime_id === 'anichin' ? 'anichin' : 'kuramanime'
                    }`}
                    className="min-h-[34px] inline-flex items-center px-3 rounded-[14px] bg-[#1B1530] border border-[#4B3D78] text-xs text-[#F4F0FC] hover:border-[#8C6BF2] transition-colors"
                  >
                    {g.name}
                  </Link>
                ))}
                {(anime.themes || []).map((t) => (
                  <span
                    key={`t-${t.slug}`}
                    className="min-h-[34px] inline-flex items-center px-3 rounded-[14px] bg-[#151126] border border-[#322854] text-xs text-[#C6BCE0]"
                  >
                    {t.name}
                  </span>
                ))}
              </div>
            )}

            <div className="rounded-[14px] bg-[#1B1530] border border-[#322854] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#322854]">
                <h2 className="font-mono text-xs text-[#C6BCE0]">INFORMASI SERIES</h2>
              </div>
              <dl className="grid grid-cols-2 sm:grid-cols-3 text-xs">
                {detailCells.map(({ icon: Icon, label, value }) => (
                  <div
                    key={label}
                    className="p-3.5 border-b border-r border-[#292045] space-y-1"
                  >
                    <dt className="flex items-center gap-1.5 font-mono text-[11px] text-[#A396C4]">
                      <Icon aria-hidden="true" className="w-3.5 h-3.5" />
                      {label}
                    </dt>
                    <dd className="text-[#F4F0FC] truncate" title={value || undefined}>
                      {value || 'Belum tersedia'}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Episodes */}
      <div className="pt-2">
        <EpisodeGrid animeId={anime.anime_id} slug={anime.slug} episodes={anime.episodes} />
      </div>
    </div>
  );
}
