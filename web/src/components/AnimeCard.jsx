'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Play } from 'lucide-react';

export default function AnimeCard({ anime, variant = 'poster' }) {
  const [imgErr, setImgErr] = useState(false);

  const href =
    anime.anime_id && anime.slug
      ? `/anime/${anime.anime_id}/${encodeURIComponent(anime.slug)}`
      : '/';

  const epHref =
    anime.anime_id && anime.slug && anime.episode_number
      ? `/anime/${anime.anime_id}/${encodeURIComponent(anime.slug)}/episode/${anime.episode_number}`
      : href;

  // Widescreen movie card variant
  if (variant === 'widescreen') {
    return (
      <Link
        href={href}
        className="group block rounded-[20px] border border-[#322854] bg-[#151126] overflow-hidden hover:border-[#7E66C4] transition-colors"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#110D1F]">
          {!imgErr && anime.poster ? (
            <img
              src={anime.poster}
              alt={anime.title}
              width={480}
              height={300}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <img
              src="/art/poster-fallback.svg"
              alt={anime.title}
              width={480}
              height={300}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0914] via-[#0B0914]/25 to-transparent"
          />
          {typeof anime.rating === 'number' && (
            <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-[#0B0914]/88 border border-[#4B3D78] font-mono text-[11px] text-[#F4C462] tabular-nums">
              ★ {anime.rating.toFixed(2)}
            </span>
          )}
        </div>

        <div className="p-4 space-y-1">
          <h3 className="font-display text-sm font-semibold text-[#F4F0FC] group-hover:text-white line-clamp-1">
            {anime.title}
          </h3>
          <div className="flex items-center justify-between font-mono text-[11px] text-[#A396C4]">
            <span>{anime.type || 'Movie'}</span>
            {anime.quality && <span>{anime.quality}</span>}
          </div>
        </div>
      </Link>
    );
  }

  // Asymmetric featured latest episode card
  if (variant === 'featured-ongoing') {
    return (
      <div className="group rounded-[22px] border border-[#3E3266] bg-gradient-to-br from-[#231B40] to-[#151126] overflow-hidden flex flex-col sm:flex-row hover:border-[#8C6BF2] transition-colors h-full">
        <Link
          href={epHref}
          className="relative sm:w-44 md:w-48 shrink-0 aspect-[2/3] bg-[#110D1F] overflow-hidden block"
        >
          {!imgErr && anime.poster ? (
            <img
              src={anime.poster}
              alt={anime.title}
              width={240}
              height={360}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <img
              src="/art/poster-fallback.svg"
              alt={anime.title}
              width={240}
              height={360}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          )}
        </Link>

        <div className="p-5 flex flex-col justify-between gap-4 min-w-0 flex-1">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <span className="px-2.5 py-0.5 rounded-full bg-[#6D4BD6] text-white font-semibold">
                TERBARU
              </span>
              {anime.episode && (
                <span className="text-[#F4F0FC] tabular-nums">{anime.episode}</span>
              )}
              {anime.quality && <span className="text-[#A396C4]">{anime.quality}</span>}
            </div>

            <Link href={href} className="block">
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#F4F0FC] group-hover:text-white leading-snug line-clamp-2">
                {anime.title}
              </h3>
            </Link>

            <p className="font-mono text-xs text-[#A396C4]">
              {[anime.type || 'Serial', anime.total_episodes ? `${anime.total_episodes} Episode` : 'Sedang tayang']
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#2C234B]">
            <Link
              href={epHref}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full bg-[#6D4BD6] hover:bg-[#8C6BF2] text-white text-xs font-semibold transition-colors"
            >
              <Play aria-hidden="true" className="w-3.5 h-3.5 fill-current" />
              {anime.episode_number ? `Putar Episode ${anime.episode_number}` : 'Buka Anime'}
            </Link>
            <Link
              href={href}
              className="inline-flex items-center min-h-[44px] px-4 rounded-full border border-[#4B3D78] text-xs text-[#C6BCE0] hover:text-[#F4F0FC] hover:border-[#8C6BF2] transition-colors"
            >
              Detail
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Default 2:3 squircle poster card
  return (
    <Link href={href} className="group block">
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[18px] bg-[#151126] border border-[#322854] group-hover:border-[#8C6BF2] transition-colors">
        {!imgErr && anime.poster ? (
          <img
            src={anime.poster}
            alt={anime.title}
            width={240}
            height={360}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <img
            src="/art/poster-fallback.svg"
            alt={anime.title}
            width={240}
            height={360}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0914]/88 via-transparent to-transparent"
        />

        {/* Minimal Play emblem on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        >
          <span className="w-11 h-11 rounded-full bg-[#6D4BD6] text-white flex items-center justify-center shadow-lg">
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </span>
        </div>

        {/* Single functional status badge (episode OR score) */}
        {anime.episode ? (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#0B0914]/90 border border-[#4B3D78] font-mono text-[10.5px] leading-none text-[#F4F0FC] tabular-nums">
            {anime.episode}
          </span>
        ) : typeof anime.rating === 'number' ? (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-full bg-[#0B0914]/90 border border-[#4B3D78] font-mono text-[10.5px] leading-none text-[#F4C462] tabular-nums">
            ★ {anime.rating.toFixed(2)}
          </span>
        ) : null}
      </div>

      <div className="mt-2.5 space-y-0.5 px-0.5">
        <h3 className="text-[13.5px] font-medium leading-snug text-[#F4F0FC] group-hover:text-white line-clamp-2">
          {anime.title}
        </h3>
        {(anime.type || anime.quality) && (
          <p className="font-mono text-[11px] text-[#A396C4]">
            {[anime.type, anime.quality].filter(Boolean).join(' · ')}
          </p>
        )}
      </div>
    </Link>
  );
}
