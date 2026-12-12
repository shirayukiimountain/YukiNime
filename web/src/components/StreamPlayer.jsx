'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Check,
  FastForward,
  Keyboard,
  Loader2,
  Maximize,
  Minimize,
  Moon,
  Pause,
  PictureInPicture2,
  Play,
  RectangleHorizontal,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Server,
  Settings,
  Settings2,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getWatchProgress, saveWatchProgress } from '@/lib/storage';

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function formatClock(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export default function StreamPlayer({
  animeId,
  slug,
  episode,
  seriesTitle = null,
  servers = [],
  poster = null,
  title = null,
  fallbackUrl = null,
  nextEpisodeNumber = null,
  nextEpisodeHref = null,
  theater = false,
  onToggleTheater = null,
  lightsOff = false,
  onToggleLightsOff = null,
  onOpenShortcuts = null,
}) {
  const router = useRouter();
  const initialServer =
    servers.find((s) => s.selected)?.id ||
    servers[0]?.id ||
    (String(animeId) === 'anichin' ? 'okru' : 'kuramadrive');
  const [server, setServer] = useState(initialServer);
  const [qualities, setQualities] = useState([]);
  const [quality, setQuality] = useState(null);
  const [embedUrl, setEmbedUrl] = useState(null);
  const [useEmbed, setUseEmbed] = useState(false);
  const [state, setState] = useState({ status: 'loading', error: null });

  const requestRef = useRef(0);
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const timelineRef = useRef(null);
  const hideTimerRef = useRef(null);
  const hudTimerRef = useRef(null);
  const resumeTimeRef = useRef(0);
  const lastSavedRef = useRef(0);

  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [seeking, setSeeking] = useState(false);
  const [hoverTime, setHoverTime] = useState(null);
  const [hoverPercent, setHoverPercent] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canPiP, setCanPiP] = useState(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [hudText, setHudText] = useState(null);
  const [nextCountdown, setNextCountdown] = useState(null);

  const apiBase = `/api/stream/${animeId}/${encodeURIComponent(slug)}/episode/${episode}`;

  const showHud = useCallback((label) => {
    setHudText(label);
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    hudTimerRef.current = setTimeout(() => setHudText(null), 1000);
  }, []);

  const persistProgress = useCallback(
    (time, dur) => {
      saveWatchProgress({
        anime_id: animeId,
        slug,
        title: seriesTitle || title || slug,
        poster,
        episode,
        currentTime: time,
        duration: dur,
      });
    },
    [animeId, slug, seriesTitle, title, poster, episode]
  );

  const load = useCallback(
    async (targetServer) => {
      const reqId = ++requestRef.current;
      setState({ status: 'loading', error: null });
      try {
        const res = await fetch(`${apiBase}?server=${encodeURIComponent(targetServer || '')}`);
        const data = await res.json();
        if (reqId !== requestRef.current) return;
        if (!res.ok || data.error) {
          setState({ status: 'error', error: data.error || `HTTP ${res.status}` });
          return;
        }
        const list = data.sources || [];
        const nextEmbed = data.embedUrl || null;
        const maxQualityPx = list.reduce(
          (max, item) => Math.max(max, Number.parseInt(String(item.quality || '0'), 10) || 0),
          0
        );
        setQualities(list);
        setEmbedUrl(nextEmbed);
        setQuality((prev) => (list.some((s) => s.quality === prev) ? prev : list[0]?.quality || null));
        setUseEmbed(Boolean(nextEmbed) && (list.length === 0 || maxQualityPx <= 240));
        setState({ status: 'ready', error: null });
      } catch (error) {
        if (reqId !== requestRef.current) return;
        setState({ status: 'error', error: error.message });
      }
    },
    [apiBase]
  );

  useEffect(() => {
    const saved = getWatchProgress(animeId, episode, slug);
    if (saved && saved.currentTime > 5 && (!saved.duration || saved.currentTime < saved.duration - 15)) {
      resumeTimeRef.current = saved.currentTime;
    } else {
      resumeTimeRef.current = 0;
    }
    setNextCountdown(null);
    load(initialServer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animeId, slug, episode]);

  useEffect(() => {
    setCanPiP(typeof document !== 'undefined' && Boolean(document.pictureInPictureEnabled));
  }, []);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Auto-next episode countdown effect
  useEffect(() => {
    if (nextCountdown === null || !nextEpisodeHref) return;
    if (nextCountdown <= 0) {
      router.push(nextEpisodeHref);
      return;
    }
    const timer = setTimeout(() => {
      setNextCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [nextCountdown, nextEpisodeHref, router]);

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    setControlsVisible(true);
    if (playing && !speedMenuOpen && !seeking) {
      hideTimerRef.current = setTimeout(() => setControlsVisible(false), 2600);
    }
  }, [playing, speedMenuOpen, seeking]);

  useEffect(() => {
    if (!playing || speedMenuOpen || seeking) {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      setControlsVisible(true);
      return;
    }
    scheduleHideControls();
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [playing, speedMenuOpen, seeking, scheduleHideControls]);

  function pickServer(next) {
    if (next === server && state.status !== 'error') return;
    if (videoRef.current && Number.isFinite(videoRef.current.currentTime)) {
      resumeTimeRef.current = videoRef.current.currentTime;
    }
    setNextCountdown(null);
    setServer(next);
    load(next);
  }

  function pickQuality(nextQuality) {
    if (nextQuality === quality) return;
    if (videoRef.current && Number.isFinite(videoRef.current.currentTime)) {
      resumeTimeRef.current = videoRef.current.currentTime;
    }
    setQuality(nextQuality);
    showHud(`Mutu ${nextQuality}`);
  }

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    setNextCountdown(null);
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, []);

  const seekBy = useCallback(
    (delta, customLabel = null) => {
      const v = videoRef.current;
      if (!v) return;
      setNextCountdown(null);
      const target = Math.max(0, Math.min(v.duration || 0, v.currentTime + delta));
      v.currentTime = target;
      setCurrentTime(target);
      showHud(customLabel || (delta > 0 ? `+${delta}s` : `${delta}s`));
    },
    [showHud]
  );

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !v.muted;
    v.muted = nextMuted;
    setMuted(nextMuted);
    showHud(nextMuted ? 'Senyap' : `${Math.round(v.volume * 100)}%`);
  }, [showHud]);

  const changeVolume = useCallback((nextVol) => {
    const v = videoRef.current;
    const clamped = Math.max(0, Math.min(1, nextVol));
    if (v) {
      v.volume = clamped;
      v.muted = clamped === 0;
    }
    setVolume(clamped);
    setMuted(clamped === 0);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await el.requestFullscreen();
    } catch {
      // ignore fullscreen rejection
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const v = videoRef.current;
    if (!v || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v.requestPictureInPicture();
    } catch {
      // ignore PiP errors
    }
  }, []);

  const selectSpeed = useCallback(
    (rate) => {
      if (videoRef.current) videoRef.current.playbackRate = rate;
      setPlaybackRate(rate);
      setSpeedMenuOpen(false);
      showHud(`${rate}x`);
    },
    [showHud]
  );

  useEffect(() => {
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '?' && onOpenShortcuts) {
        e.preventDefault();
        onOpenShortcuts();
        return;
      }

      switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'arrowleft':
          e.preventDefault();
          seekBy(-5);
          break;
        case 'arrowright':
          e.preventDefault();
          seekBy(5);
          break;
        case 'j':
          e.preventDefault();
          seekBy(-10);
          break;
        case 'l':
          e.preventDefault();
          seekBy(10);
          break;
        case 's':
          e.preventDefault();
          seekBy(85, 'Lewati OP +85s');
          break;
        case 'arrowup':
          e.preventDefault();
          changeVolume(volume + 0.1);
          showHud(`${Math.round(Math.min(1, volume + 0.1) * 100)}%`);
          break;
        case 'arrowdown':
          e.preventDefault();
          changeVolume(volume - 0.1);
          showHud(`${Math.round(Math.max(0, volume - 0.1) * 100)}%`);
          break;
        case 'm':
          e.preventDefault();
          toggleMute();
          break;
        case 'f':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 't':
          if (onToggleTheater) {
            e.preventDefault();
            onToggleTheater();
          }
          break;
        case 'd':
          if (onToggleLightsOff) {
            e.preventDefault();
            onToggleLightsOff();
          }
          break;
        case 'escape':
          setSpeedMenuOpen(false);
          setNextCountdown(null);
          break;
        default:
          break;
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    togglePlay,
    seekBy,
    changeVolume,
    volume,
    showHud,
    toggleMute,
    toggleFullscreen,
    onToggleTheater,
    onToggleLightsOff,
    onOpenShortcuts,
  ]);

  function getTimeFromClientX(clientX) {
    const bar = timelineRef.current;
    if (!bar || !duration) return { time: 0, pct: 0 };
    const rect = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return { time: pct * duration, pct: pct * 100 };
  }

  function handleTimelineDown(e) {
    if (!duration || !videoRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setSeeking(true);
    setNextCountdown(null);
    const { time, pct } = getTimeFromClientX(e.clientX);
    videoRef.current.currentTime = time;
    setCurrentTime(time);
    setHoverTime(time);
    setHoverPercent(pct);
  }

  function handleTimelineMove(e) {
    if (!duration) return;
    const { time, pct } = getTimeFromClientX(e.clientX);
    setHoverTime(time);
    setHoverPercent(pct);
    if (seeking && videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }

  function handleTimelineUp(e) {
    if (seeking) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setSeeking(false);
      if (videoRef.current) {
        persistProgress(videoRef.current.currentTime, videoRef.current.duration);
      }
    }
  }

  const qs = new URLSearchParams();
  if (server) qs.set('server', server);
  if (quality) qs.set('quality', quality);
  const videoSrc =
    state.status === 'ready' && !useEmbed && qualities.length > 0 ? `${apiBase}/video?${qs}` : null;
  const activeEmbedSrc = state.status === 'ready' && useEmbed && embedUrl ? embedUrl : null;

  const playedPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;
  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className={`space-y-3 ${lightsOff ? 'relative z-40' : ''}`}>
      <div
        ref={containerRef}
        onMouseMove={scheduleHideControls}
        onMouseLeave={() => {
          if (playing && !speedMenuOpen && !seeking) setControlsVisible(false);
        }}
        className={`relative w-full overflow-hidden bg-black select-none ${
          isFullscreen
            ? 'h-screen w-screen rounded-none'
            : 'aspect-video rounded-[14px] border border-[#322854]'
        } ${videoSrc && !controlsVisible ? 'cursor-none' : ''}`}
      >
        {activeEmbedSrc ? (
          <iframe
            key={activeEmbedSrc}
            src={activeEmbedSrc}
            title={title || `Episode ${episode}`}
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="no-referrer"
            className="h-full w-full border-0 bg-black"
          />
        ) : videoSrc ? (
          <>
            <video
              ref={videoRef}
              key={`${server}:${quality}`}
              src={videoSrc}
              poster={poster || undefined}
              playsInline
              autoPlay
              preload="metadata"
              onClick={() => {
                if (speedMenuOpen) {
                  setSpeedMenuOpen(false);
                  return;
                }
                togglePlay();
              }}
              onDoubleClick={toggleFullscreen}
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
                v.volume = volume;
                v.muted = muted;
                v.playbackRate = playbackRate;
                if (resumeTimeRef.current > 0 && resumeTimeRef.current < (v.duration || Infinity)) {
                  const target = resumeTimeRef.current;
                  v.currentTime = target;
                  setCurrentTime(target);
                  resumeTimeRef.current = 0;
                  showHud(`Dilanjutkan dari ${formatClock(target)}`);
                }
              }}
              onPlay={() => {
                setPlaying(true);
                setBuffering(false);
                setNextCountdown(null);
              }}
              onPause={(e) => {
                setPlaying(false);
                persistProgress(e.currentTarget.currentTime, e.currentTarget.duration);
              }}
              onEnded={(e) => {
                setPlaying(false);
                persistProgress(e.currentTarget.duration || e.currentTarget.currentTime, e.currentTarget.duration);
                if (nextEpisodeHref) {
                  setNextCountdown(5);
                }
              }}
              onWaiting={() => setBuffering(true)}
              onPlaying={() => setBuffering(false)}
              onCanPlay={() => setBuffering(false)}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (!seeking) setCurrentTime(v.currentTime);
                if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
                if (v.buffered && v.buffered.length > 0) {
                  setBufferedEnd(v.buffered.end(v.buffered.length - 1));
                }
                const now = Date.now();
                if (now - lastSavedRef.current >= 4000) {
                  lastSavedRef.current = now;
                  persistProgress(v.currentTime, v.duration);
                }
              }}
              onProgress={(e) => {
                const v = e.currentTarget;
                if (v.buffered && v.buffered.length > 0) {
                  setBufferedEnd(v.buffered.end(v.buffered.length - 1));
                }
              }}
              onError={() => {
                setBuffering(false);
                setState({
                  status: 'error',
                  error: 'Pemutar gagal memuat stream video. Coba ganti server atau muat ulang.',
                });
              }}
              className="h-full w-full bg-black object-contain"
            >
              <track kind="captions" />
            </video>

            {/* Buffering spinner */}
            {buffering && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                <div className="p-3 rounded-full bg-[#0B0914]/85 border border-[#4B3D78]">
                  <Loader2 aria-hidden="true" className="w-7 h-7 text-[#F4F0FC] animate-spin" />
                </div>
              </div>
            )}

            {/* Center Pause Play Button */}
            {!playing && !buffering && nextCountdown === null && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label="Putar video"
                  className="pointer-events-auto flex items-center justify-center w-16 h-16 rounded-full bg-[#6D4BD6] hover:bg-[#8C6BF2] text-white transition-colors"
                >
                  <Play aria-hidden="true" className="w-6 h-6 fill-current ml-0.5" />
                </button>
              </div>
            )}

            {/* Auto-Next Episode Countdown Card */}
            {nextCountdown !== null && nextEpisodeHref && (
              <div
                role="dialog"
                aria-label="Episode berikutnya"
                className="absolute right-4 bottom-20 z-30 w-72 rounded-[14px] bg-[#151126]/96 border border-[#4B3D78] p-4 space-y-3 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10.5px] text-[#C4B0FF] tabular-nums">
                      OTOMATIS DALAM {nextCountdown} DETIK
                    </p>
                    <p className="font-display text-sm font-bold text-[#F4F0FC] mt-0.5">
                      Episode {nextEpisodeNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNextCountdown(null)}
                    aria-label="Batalkan putar otomatis"
                    className="w-7 h-7 rounded-[10px] flex items-center justify-center text-[#A396C4] hover:text-white hover:bg-[#2A2247]"
                  >
                    <X aria-hidden="true" className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => router.push(nextEpisodeHref)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-[14px] bg-[#6D4BD6] hover:bg-[#8C6BF2] text-white text-xs font-semibold transition-colors"
                  >
                    <Play aria-hidden="true" className="w-3.5 h-3.5 fill-current" />
                    Putar Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={() => setNextCountdown(null)}
                    className="min-h-[38px] px-3 rounded-[14px] bg-[#1B1530] border border-[#4B3D78] text-xs text-[#C6BCE0] hover:text-[#F4F0FC]"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}

            {/* Action HUD */}
            {hudText && (
              <div
                role="status"
                aria-live="polite"
                className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-[10px] bg-[#0B0914]/92 border border-[#4B3D78] font-mono text-xs text-[#F4F0FC]"
              >
                {hudText}
              </div>
            )}

            {/* Custom Floating Cinema Controls */}
            <div
              className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#0B0914] via-[#0B0914]/82 to-transparent pt-10 pb-2.5 px-3 sm:px-4 transition-opacity duration-200 ${
                controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              {/* Scrubber */}
              <div
                ref={timelineRef}
                role="slider"
                tabIndex={0}
                aria-label="Posisi pemutaran video"
                aria-valuemin={0}
                aria-valuemax={Math.floor(duration)}
                aria-valuenow={Math.floor(currentTime)}
                onPointerDown={handleTimelineDown}
                onPointerMove={handleTimelineMove}
                onPointerUp={handleTimelineUp}
                onPointerLeave={() => {
                  if (!seeking) setHoverTime(null);
                }}
                className="group/scrub relative h-6 flex items-center touch-none"
              >
                {hoverTime !== null && duration > 0 && (
                  <div
                    style={{ left: `${Math.max(4, Math.min(96, hoverPercent))}%` }}
                    className="pointer-events-none absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#0B0914] border border-[#4B3D78] font-mono text-[10px] text-[#F4F0FC] tabular-nums whitespace-nowrap"
                  >
                    {formatClock(hoverTime)}
                  </div>
                )}

                <div className="relative w-full h-1 group-hover/scrub:h-1.5 rounded-full bg-white/20 transition-all overflow-hidden">
                  <div
                    style={{ width: `${bufferedPct}%` }}
                    className="absolute inset-y-0 left-0 bg-white/35"
                  />
                  <div
                    style={{ width: `${playedPct}%` }}
                    className="absolute inset-y-0 left-0 bg-[#8C6BF2]"
                  />
                </div>

                <div
                  style={{ left: `${playedPct}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#F4F0FC] border-2 border-[#8C6BF2] opacity-0 group-hover/scrub:opacity-100 transition-opacity"
                />
              </div>

              {/* Control Row */}
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? 'Jeda video' : 'Putar video'}
                    className="w-9 h-9 rounded-[14px] flex items-center justify-center text-[#F4F0FC] hover:bg-white/10 transition-colors"
                  >
                    {playing ? (
                      <Pause aria-hidden="true" className="w-4 h-4 fill-current" />
                    ) : (
                      <Play aria-hidden="true" className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => seekBy(-10)}
                    aria-label="Mundur 10 detik"
                    title="Mundur 10 detik (J)"
                    className="hidden sm:flex w-9 h-9 rounded-[14px] items-center justify-center text-[#C6BCE0] hover:text-[#F4F0FC] hover:bg-white/10 transition-colors"
                  >
                    <RotateCcw aria-hidden="true" className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => seekBy(10)}
                    aria-label="Maju 10 detik"
                    title="Maju 10 detik (L)"
                    className="hidden sm:flex w-9 h-9 rounded-[14px] items-center justify-center text-[#C6BCE0] hover:text-[#F4F0FC] hover:bg-white/10 transition-colors"
                  >
                    <RotateCw aria-hidden="true" className="w-4 h-4" />
                  </button>

                  {/* Skip OP/ED +85s */}
                  <button
                    type="button"
                    onClick={() => seekBy(85, 'Lewati OP +85s')}
                    aria-label="Lewati intro 85 detik"
                    title="Lewati OP/ED +85 detik (S)"
                    className="hidden md:inline-flex items-center gap-1 h-8 px-2 rounded-[14px] border border-white/15 bg-white/[0.06] hover:bg-white/15 font-mono text-[11px] text-[#F4F0FC] transition-colors"
                  >
                    <FastForward aria-hidden="true" className="w-3 h-3" />
                    +85s
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={muted ? 'Aktifkan suara' : 'Senyapkan suara'}
                      title="Senyap (M)"
                      className="w-9 h-9 rounded-[14px] flex items-center justify-center text-[#F4F0FC] hover:bg-white/10 transition-colors"
                    >
                      <VolumeIcon aria-hidden="true" className="w-4 h-4" />
                    </button>
                    <label htmlFor="player-volume" className="sr-only">
                      Volume
                    </label>
                    <input
                      id="player-volume"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={muted ? 0 : volume}
                      onChange={(e) => changeVolume(Number(e.target.value))}
                      className="hidden sm:block w-16 accent-[#8C6BF2] h-1 bg-white/25 rounded"
                    />
                  </div>

                  <div className="ml-1 font-mono text-[11px] sm:text-xs text-[#F4F0FC] tabular-nums">
                    <span>{formatClock(currentTime)}</span>
                    <span className="text-[#A396C4] mx-1">/</span>
                    <span className="text-[#C6BCE0]">{formatClock(duration)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 relative">
                  {/* Speed selector */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSpeedMenuOpen((v) => !v)}
                      aria-expanded={speedMenuOpen}
                      aria-label="Kecepatan putar"
                      title="Kecepatan putar"
                      className={`h-9 px-2.5 rounded-[14px] inline-flex items-center gap-1.5 text-[#F4F0FC] hover:bg-white/10 transition-colors ${
                        speedMenuOpen ? 'bg-white/15' : ''
                      }`}
                    >
                      <Settings aria-hidden="true" className="w-4 h-4" />
                      {playbackRate !== 1 && (
                        <span className="font-mono text-[11px] text-[#C4B0FF]">{playbackRate}x</span>
                      )}
                    </button>

                    {speedMenuOpen && (
                      <div className="absolute right-0 bottom-11 w-40 rounded-[14px] bg-[#1B1530] border border-[#4B3D78] p-1 text-xs shadow-xl">
                        <p className="px-2.5 py-1.5 font-mono text-[10px] text-[#A396C4] border-b border-[#322854]">
                          KECEPATAN
                        </p>
                        {SPEED_OPTIONS.map((rate) => (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => selectSpeed(rate)}
                            className="w-full flex items-center justify-between px-2.5 py-2 rounded-[10px] hover:bg-[#2A2247] text-[#F4F0FC] font-mono text-[11px]"
                          >
                            <span>{rate === 1 ? '1x Normal' : `${rate}x`}</span>
                            {playbackRate === rate && (
                              <Check aria-hidden="true" className="w-3.5 h-3.5 text-[#C4B0FF]" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {onToggleLightsOff && !isFullscreen && (
                    <button
                      type="button"
                      onClick={onToggleLightsOff}
                      aria-pressed={lightsOff}
                      aria-label="Mode lampu redup"
                      title="Lampu redup (D)"
                      className={`hidden sm:flex w-9 h-9 rounded-[14px] items-center justify-center transition-colors ${
                        lightsOff
                          ? 'text-[#F4C462] bg-white/10'
                          : 'text-[#F4F0FC] hover:bg-white/10'
                      }`}
                    >
                      <Moon aria-hidden="true" className="w-4 h-4" />
                    </button>
                  )}

                  {canPiP && (
                    <button
                      type="button"
                      onClick={togglePiP}
                      aria-label="Picture in Picture"
                      title="Picture-in-Picture"
                      className="hidden sm:flex w-9 h-9 rounded-[14px] items-center justify-center text-[#F4F0FC] hover:bg-white/10 transition-colors"
                    >
                      <PictureInPicture2 aria-hidden="true" className="w-4 h-4" />
                    </button>
                  )}

                  {onToggleTheater && !isFullscreen && (
                    <button
                      type="button"
                      onClick={onToggleTheater}
                      aria-pressed={theater}
                      aria-label="Mode Teater"
                      title="Mode Teater (T)"
                      className={`hidden lg:flex w-9 h-9 rounded-[14px] items-center justify-center transition-colors ${
                        theater
                          ? 'text-[#C4B0FF] bg-white/10'
                          : 'text-[#F4F0FC] hover:bg-white/10'
                      }`}
                    >
                      <RectangleHorizontal aria-hidden="true" className="w-4 h-4" />
                    </button>
                  )}

                  {onOpenShortcuts && !isFullscreen && (
                    <button
                      type="button"
                      onClick={onOpenShortcuts}
                      aria-label="Lihat pintasan keyboard"
                      title="Pintasan keyboard (?)"
                      className="hidden md:flex w-9 h-9 rounded-[14px] items-center justify-center text-[#C6BCE0] hover:text-[#F4F0FC] hover:bg-white/10 transition-colors"
                    >
                      <Keyboard aria-hidden="true" className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
                    title="Layar penuh (F)"
                    className="w-9 h-9 rounded-[14px] flex items-center justify-center text-[#F4F0FC] hover:bg-white/10 transition-colors"
                  >
                    {isFullscreen ? (
                      <Minimize aria-hidden="true" className="w-4 h-4" />
                    ) : (
                      <Maximize aria-hidden="true" className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : state.status === 'loading' ? (
          <div
            role="status"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#151126] p-6 text-center"
          >
            {poster && (
              <img
                src={poster}
                alt=""
                aria-hidden="true"
                width={1280}
                height={720}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover opacity-20"
              />
            )}
            <div className="relative z-10 flex flex-col items-center gap-2.5">
              <Loader2 aria-hidden="true" className="w-7 h-7 animate-spin text-[#8C6BF2]" />
              <p className="text-xs font-mono text-[#F4F0FC]">
                Menghubungkan stream{server ? ` dari ${server}` : ''}...
              </p>
              <p className="text-xs text-[#A396C4]">Mohon tunggu sebentar</p>
            </div>
          </div>
        ) : (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#151126]"
          >
            <AlertTriangle aria-hidden="true" className="w-7 h-7 text-[#F4C462]" />
            <p className="font-display text-base text-[#F4F0FC] font-semibold">
              Stream tidak dapat dimuat
            </p>
            <p className="text-xs text-[#C6BCE0] max-w-md break-words">{state.error}</p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => load(server)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[14px] bg-[#6D4BD6] hover:bg-[#8C6BF2] text-white text-xs font-semibold transition-colors"
              >
                <RefreshCw aria-hidden="true" className="w-3.5 h-3.5" />
                Muat ulang stream
              </button>
              {fallbackUrl && (
                <a
                  href={fallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[14px] bg-[#1B1530] border border-[#4B3D78] text-[#F4F0FC] text-xs font-medium hover:bg-[#2A2247]"
                >
                  <Play aria-hidden="true" className="w-3.5 h-3.5" />
                  Buka di situs sumber
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Unified Cinema Server & Quality Control Console */}
      <div className="rounded-[14px] bg-[#1B1530] border border-[#322854] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#A396C4] mr-1">
            <Server aria-hidden="true" className="w-3.5 h-3.5" />
            SERVER
          </span>
          {servers.map((srv) => {
            const active = (server || initialServer) === srv.id;
            return (
              <button
                key={srv.id}
                type="button"
                aria-pressed={active}
                onClick={() => pickServer(srv.id)}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-[14px] border font-mono text-[11px] transition-colors ${
                  active
                    ? 'bg-[#6D4BD6] border-[#8C6BF2] text-white font-semibold'
                    : 'bg-[#151126] border-[#322854] text-[#C6BCE0] hover:text-[#F4F0FC] hover:border-[#5E4D94]'
                }`}
              >
                {active && <Check aria-hidden="true" className="w-3 h-3" />}
                <span>{srv.label || srv.id}</span>
              </button>
            );
          })}
        </div>

        {(qualities.length > 1 || embedUrl) && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#322854]">
            {qualities.length > 1 && !useEmbed && (
              <>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#A396C4] mr-1">
                  <Settings2 aria-hidden="true" className="w-3.5 h-3.5" />
                  MUTU
                </span>
                {qualities.map((q) => {
                  const active = quality === q.quality;
                  return (
                    <button
                      key={q.quality}
                      type="button"
                      aria-pressed={active}
                      onClick={() => pickQuality(q.quality)}
                      className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-[14px] border font-mono text-[11px] transition-colors ${
                        active
                          ? 'bg-[#F4F0FC] border-[#F4F0FC] text-[#0B0914] font-semibold'
                          : 'bg-[#151126] border-[#322854] text-[#C6BCE0] hover:text-[#F4F0FC] hover:border-[#5E4D94]'
                      }`}
                    >
                      {q.quality}
                    </button>
                  );
                })}
              </>
            )}
            {embedUrl && qualities.length > 0 && (
              <button
                type="button"
                onClick={() => setUseEmbed((v) => !v)}
                className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-[14px] border border-[#4B3D78] bg-[#151126] hover:bg-[#2A2247] font-mono text-[11px] text-[#C6BCE0] hover:text-[#F4F0FC] transition-colors"
              >
                {useEmbed ? 'Player Native' : 'Mode Embed'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
