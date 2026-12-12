'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Keyboard,
  Moon,
  Play,
  RectangleHorizontal,
  Share2,
  X,
} from 'lucide-react';
import StreamPlayer from '@/components/StreamPlayer';
import EpisodeGrid from '@/components/EpisodeGrid';
import WatchlistButton from '@/components/WatchlistButton';

const SHORTCUTS = [
  { keys: 'Space / K', desc: 'Putar atau jeda video' },
  { keys: '← / →', desc: 'Mundur atau maju 5 detik' },
  { keys: 'J / L', desc: 'Mundur atau maju 10 detik' },
  { keys: 'S', desc: 'Lewati intro atau outro (+85 detik)' },
  { keys: '↑ / ↓', desc: 'Naikkan atau turunkan volume' },
  { keys: 'M', desc: 'Senyapkan suara' },
  { keys: 'T', desc: 'Mode teater layar lebar' },
  { keys: 'D', desc: 'Mode lampu redup (Lights Off)' },
  { keys: 'F', desc: 'Layar penuh (Fullscreen)' },
  { keys: '? / Esc', desc: 'Buka atau tutup daftar pintasan' },
];

export default function WatchShell({
  animeId,
  slug,
  ep,
  episode,
  anime,
  allEpisodes,
  prevEp,
  nextEp,
}) {
  const [theater, setTheater] = useState(false);
  const [lightsOff, setLightsOff] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        if (shortcutsOpen) setShortcutsOpen(false);
        else if (lightsOff) setLightsOff(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcutsOpen, lightsOff]);

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  }

  const nextEpisodeHref = nextEp
    ? `/anime/${animeId}/${encodeURIComponent(slug)}/episode/${nextEp.episode_number}`
    : null;

  const playerNode = (
    <StreamPlayer
      animeId={animeId}
      slug={slug}
      episode={ep}
      seriesTitle={anime?.title || null}
      servers={episode.servers || []}
      poster={anime?.poster || null}
      title={episode.title}
      fallbackUrl={episode.url}
      nextEpisodeNumber={nextEp?.episode_number ?? null}
      nextEpisodeHref={nextEpisodeHref}
      theater={theater}
      onToggleTheater={() => setTheater((t) => !t)}
      lightsOff={lightsOff}
      onToggleLightsOff={() => setLightsOff((l) => !l)}
      onOpenShortcuts={() => setShortcutsOpen(true)}
    />
  );

  const infoNode = (
    <div className="space-y-6 min-w-0">
      <div className="pb-5 border-b border-[#322854] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F4F0FC] leading-snug">
              {episode.title}
            </h1>
            <p className="font-mono text-xs text-[#A396C4] flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-[#1B1530] border border-[#4B3D78] text-[#C4B0FF] uppercase">
                {String(animeId) === 'anichin' ? 'Anichin' : 'Kuramanime'}
              </span>
              {anime && (
                <span>
                  {[anime.type, anime.season, anime.quality, anime.duration]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {anime && <WatchlistButton anime={anime} />}

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-[14px] bg-[#1B1530] border border-[#4B3D78] text-xs font-medium text-[#F4F0FC] hover:bg-[#2A2247] transition-colors"
          >
            {copied ? (
              <>
                <Check aria-hidden="true" className="w-3.5 h-3.5 text-[#F4C462]" />
                Tersalin
              </>
            ) : (
              <>
                <Share2 aria-hidden="true" className="w-3.5 h-3.5 text-[#C6BCE0]" />
                Bagikan
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setLightsOff((l) => !l)}
            aria-pressed={lightsOff}
            className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-[14px] border text-xs font-medium transition-colors ${
              lightsOff
                ? 'bg-[#F4F0FC] text-[#0B0914] border-[#F4F0FC] font-semibold'
                : 'bg-[#1B1530] border-[#4B3D78] text-[#F4F0FC] hover:bg-[#2A2247]'
            }`}
          >
            <Moon aria-hidden="true" className="w-3.5 h-3.5" />
            {lightsOff ? 'Nyalakan Lampu' : 'Lampu Redup'}
          </button>

          <button
            type="button"
            onClick={() => setTheater((t) => !t)}
            aria-pressed={theater}
            className={`hidden lg:inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-[14px] border text-xs font-medium transition-colors ${
              theater
                ? 'bg-[#F4F0FC] text-[#0B0914] border-[#F4F0FC] font-semibold'
                : 'bg-[#1B1530] border-[#4B3D78] text-[#F4F0FC] hover:bg-[#2A2247]'
            }`}
          >
            <RectangleHorizontal aria-hidden="true" className="w-3.5 h-3.5" />
            {theater ? 'Normal' : 'Teater'}
          </button>

          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-[14px] bg-[#1B1530] border border-[#4B3D78] text-xs font-medium text-[#C6BCE0] hover:text-[#F4F0FC] hover:bg-[#2A2247] transition-colors"
          >
            <Keyboard aria-hidden="true" className="w-3.5 h-3.5" />
            Pintasan (?)
          </button>
        </div>
      </div>

      {/* Series Summary Card */}
      {anime && (
        <div className="rounded-[14px] bg-[#1B1530] border border-[#322854] p-4 flex gap-4 items-start">
          <Link
            href={`/anime/${animeId}/${encodeURIComponent(slug)}`}
            className="w-20 sm:w-24 shrink-0 aspect-[2/3] rounded-[10px] overflow-hidden bg-[#151126] border border-[#322854] block"
          >
            {anime.poster ? (
              <img
                src={anime.poster}
                alt={anime.title}
                width={96}
                height={144}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src="/art/poster-fallback.svg"
                alt={anime.title}
                width={96}
                height={144}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            )}
          </Link>

          <div className="min-w-0 flex-1 space-y-2">
            <Link
              href={`/anime/${animeId}/${encodeURIComponent(slug)}`}
              className="font-display text-base font-bold text-[#F4F0FC] hover:underline underline-offset-4 block"
            >
              {anime.title}
            </Link>

            {anime.genres?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {anime.genres.map((g) => (
                  <Link
                    key={g.slug}
                    href={`/genre/${encodeURIComponent(g.slug)}?provider=${
                      String(animeId) === 'anichin' ? 'anichin' : 'kuramanime'
                    }`}
                    className="px-2 py-0.5 rounded-full bg-[#151126] border border-[#322854] text-[11px] text-[#C6BCE0] hover:text-[#F4F0FC] hover:border-[#5E4D94]"
                  >
                    {g.name}
                  </Link>
                ))}
              </div>
            )}

            {anime.synopsis && (
              <p className="text-xs text-[#C6BCE0] line-clamp-3 leading-relaxed">
                {anime.synopsis}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const sidebarNode = (
    <aside className="rounded-[14px] bg-[#151126] border border-[#322854] p-4 space-y-4 lg:sticky lg:top-20">
      <EpisodeGrid
        animeId={animeId}
        slug={slug}
        episodes={allEpisodes}
        activeEpisode={Number(ep)}
        compact
      />
    </aside>
  );

  return (
    <div className="space-y-6">
      {/* Lights-Off Cinema Backdrop */}
      {lightsOff && (
        <div
          aria-hidden="true"
          onClick={() => setLightsOff(false)}
          className="fixed inset-0 z-30 bg-[#070510]/92"
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/anime/${animeId}/${encodeURIComponent(slug)}`}
          className="inline-flex items-center gap-1.5 min-h-[40px] text-xs text-[#C6BCE0] hover:text-[#F4F0FC] transition-colors"
        >
          <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
          Kembali ke {anime?.title || 'detail series'}
        </Link>

        <div className="flex items-center gap-2">
          {prevEp ? (
            <Link
              href={`/anime/${animeId}/${encodeURIComponent(slug)}/episode/${prevEp.episode_number}`}
              className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-[14px] bg-[#1B1530] border border-[#4B3D78] text-xs text-[#F4F0FC] hover:bg-[#2A2247] transition-colors"
            >
              <ChevronLeft aria-hidden="true" className="w-3.5 h-3.5" />
              Ep {prevEp.episode_number}
            </Link>
          ) : null}
          {nextEp ? (
            <Link
              href={nextEpisodeHref}
              className="inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-[14px] bg-[#6D4BD6] hover:bg-[#8C6BF2] text-white text-xs font-semibold transition-colors"
            >
              <Play aria-hidden="true" className="w-3 h-3 fill-current" />
              Lanjut Ep {nextEp.episode_number}
              <ChevronRight aria-hidden="true" className="w-3.5 h-3.5" />
            </Link>
          ) : null}
        </div>
      </div>

      {theater ? (
        <div className="space-y-7">
          {playerNode}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_330px] gap-7 items-start">
            {infoNode}
            {sidebarNode}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_330px] gap-7 items-start">
          <div className="min-w-0 space-y-6">
            {playerNode}
            {infoNode}
          </div>
          {sidebarNode}
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      {shortcutsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pintasan keyboard pemutar video"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            aria-hidden="true"
            onClick={() => setShortcutsOpen(false)}
            className="fixed inset-0 bg-[#070510]/82"
          />

          <div className="relative z-10 w-full max-w-md rounded-[14px] bg-[#151126] border border-[#4B3D78] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#322854] bg-[#1B1530]">
              <div className="flex items-center gap-2">
                <Keyboard aria-hidden="true" className="w-4 h-4 text-[#C4B0FF]" />
                <h2 className="font-display text-sm font-bold text-[#F4F0FC]">
                  Pintasan Keyboard Pemutar
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                aria-label="Tutup pintasan keyboard"
                className="w-8 h-8 rounded-[14px] flex items-center justify-center text-[#A396C4] hover:text-[#F4F0FC] hover:bg-[#2A2247]"
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            <dl className="divide-y divide-[#292045] text-xs">
              {SHORTCUTS.map((item) => (
                <div
                  key={item.keys}
                  className="px-4 py-2.5 flex items-center justify-between gap-4"
                >
                  <dt className="text-[#C6BCE0]">{item.desc}</dt>
                  <dd className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[#1B1530] border border-[#4B3D78] text-[#F4F0FC] shrink-0">
                    {item.keys}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
