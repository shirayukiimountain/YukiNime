'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import YukiSnow from '@/components/YukiSnow';
import { CHARACTER_SLOTS } from '@/lib/character-slots';

export default function HeroSpotlight({ items = [] }) {
  const [index, setIndex] = useState(0);
  if (!items || items.length === 0) return null;

  const slides = items.slice(0, 6);
  const active = slides[index] || slides[0];
  const href =
    active.anime_id && active.slug
      ? `/anime/${active.anime_id}/${encodeURIComponent(active.slug)}`
      : '/';

  function prev() {
    setIndex((i) => (i - 1 + slides.length) % slides.length);
  }
  function next() {
    setIndex((i) => (i + 1) % slides.length);
  }

  return (
    <section
      aria-label="Sorotan utama"
      className="relative pt-2 sm:pt-6 pb-2"
    >
      <div className="relative flex items-center gap-2 sm:gap-3">
        {/* Left Flanking Chevron (Genshin reference signature) */}
        {slides.length > 1 && (
          <button
            type="button"
            onClick={prev}
            aria-label="Sorotan sebelumnya"
            className="hidden md:inline-flex shrink-0 w-11 h-11 rounded-full items-center justify-center bg-[#1A1430] border border-[#3E3266] text-[#C4B0FF] hover:bg-[#2A2247] hover:text-white transition-colors"
          >
            <ChevronLeft aria-hidden="true" className="w-6 h-6" />
          </button>
        )}

        {/* Main Rounded Inazuma Banner Card with Pop-Out Right Stage */}
        <div className="relative flex-1 min-w-0 rounded-[28px] sm:rounded-[36px] bg-gradient-to-br from-[#433372] via-[#2C224E] to-[#1A1430] border border-[#52408A] shadow-[0_24px_60px_rgba(7,5,16,0.65)]">
          {/* Clipped decorative backdrop layer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px] sm:rounded-[36px]"
          >
            {active.banner && (
              <img
                src={active.banner}
                alt=""
                width={1280}
                height={720}
                fetchPriority="high"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover object-center opacity-22 mix-blend-luminosity scale-105"
              />
            )}

            {/* Soft geometric circular blobs inspired by reference */}
            <div className="absolute -left-16 -bottom-24 w-[320px] sm:w-[440px] h-[320px] sm:h-[440px] rounded-full bg-[#7A61BD]/30" />
            <div className="absolute -right-10 -bottom-16 w-[280px] sm:w-[390px] h-[280px] sm:h-[390px] rounded-full bg-[#9B7EF4]/26 border border-[#C4B0FF]/18" />

            {/* Subtle dark scrim for guaranteed WCAG AAA text legibility */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#1A1332]/82 via-[#241B44]/55 to-[#1B1433]/35" />

            <YukiSnow density="hero" />
          </div>

          {/* Content + Pop-out Character Grid */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px] gap-6 items-center px-6 sm:px-10 lg:px-12 py-8 sm:py-10 min-h-[300px] sm:min-h-[340px]">
            {/* Left Copy + Progress Bars + Underline CTA */}
            <div className="space-y-4 min-w-0">
              {active.genres?.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {active.genres.slice(0, 3).map((g) => (
                    <Link
                      key={g.slug}
                      href={`/genre/${encodeURIComponent(g.slug)}`}
                      className="px-2.5 py-1 rounded-full bg-[#151126]/75 border border-[#5B4896] text-[11px] font-medium text-[#E6DDF8] hover:border-[#C4B0FF] hover:text-white transition-colors"
                    >
                      {g.name}
                    </Link>
                  ))}
                </div>
              )}

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-white leading-[1.1] line-clamp-2">
                {active.title}
              </h1>

              {active.description && (
                <p className="text-sm sm:text-[15px] text-[#E6DDF8] line-clamp-2 leading-relaxed max-w-xl">
                  {active.description}
                </p>
              )}

              <div className="pt-3 flex flex-wrap items-center justify-between gap-5 max-w-xl">
                {/* Horizontal Line Progress Indicators (like reference) */}
                {slides.length > 1 && (
                  <div
                    role="tablist"
                    aria-label="Pilih slide sorotan"
                    className="flex items-center gap-2.5"
                  >
                    {slides.map((slide, i) => {
                      const isActive = i === index;
                      return (
                        <button
                          key={`${slide.anime_id || i}-${slide.slug}`}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          aria-label={`Slide ${i + 1}: ${slide.title}`}
                          onClick={() => setIndex(i)}
                          className="py-2 group"
                        >
                          <span
                            className={`block h-[3px] rounded-full transition-all ${
                              isActive
                                ? 'w-11 bg-white'
                                : 'w-8 bg-[#7B68B0]/65 group-hover:bg-[#C4B0FF]'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Signature Bold Underline CTA + Play */}
                <div className="flex items-center gap-3">
                  <Link
                    href={href}
                    className="group inline-flex flex-col items-start min-h-[44px] justify-center"
                  >
                    <span className="inline-flex items-center gap-2 font-display text-base sm:text-lg font-bold text-white group-hover:text-[#E6DDF8] transition-colors">
                      <Play aria-hidden="true" className="w-4 h-4 fill-current text-[#C4B0FF]" />
                      Tonton Sekarang
                    </span>
                    <span
                      aria-hidden="true"
                      className="mt-1 h-[3.5px] w-full rounded-full bg-white group-hover:bg-[#C4B0FF] transition-colors"
                    />
                  </Link>

                  {/* Mobile arrows */}
                  {slides.length > 1 && (
                    <div className="inline-flex md:hidden items-center gap-1.5 ml-2">
                      <button
                        type="button"
                        onClick={prev}
                        aria-label="Sorotan sebelumnya"
                        className="w-10 h-10 rounded-full bg-[#151126]/80 border border-[#4B3D78] flex items-center justify-center text-[#F4F0FC]"
                      >
                        <ChevronLeft aria-hidden="true" className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={next}
                        aria-label="Sorotan berikutnya"
                        className="w-10 h-10 rounded-full bg-[#151126]/80 border border-[#4B3D78] flex items-center justify-center text-[#F4F0FC]"
                      >
                        <ChevronRight aria-hidden="true" className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Pop-Out Showcase Stage (breaks above/below banner edge like Raiden Shogun) */}
            <div className="relative flex items-center justify-center lg:justify-end">
              {CHARACTER_SLOTS.heroCutout ? (
                <img
                  src={CHARACTER_SLOTS.heroCutout}
                  alt={CHARACTER_SLOTS.heroCutoutAlt}
                  width={360}
                  height={420}
                  fetchPriority="high"
                  className="pointer-events-none select-none lg:-mt-16 lg:-mb-12 h-[260px] sm:h-[320px] lg:h-[400px] w-auto object-contain drop-shadow-[0_18px_36px_rgba(8,6,18,0.85)]"
                />
              ) : (
                <Link
                  href={href}
                  aria-label={`Buka ${active.title}`}
                  className="group relative block lg:-mt-12 lg:-mb-8"
                >
                  <div className="relative w-[220px] sm:w-[260px] lg:w-[290px] aspect-[16/10] lg:aspect-[4/5] rounded-[24px] overflow-hidden border-2 border-[#C4B0FF]/40 bg-[#151126] shadow-[0_22px_50px_rgba(7,5,16,0.75)] transition-transform duration-300 group-hover:-translate-y-1">
                    {active.banner ? (
                      <img
                        src={active.banner}
                        alt={active.title}
                        width={290}
                        height={362}
                        fetchPriority="high"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <img
                        src="/art/poster-fallback.svg"
                        alt={active.title}
                        width={290}
                        height={362}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0914]/75 via-transparent to-transparent"
                    />
                    <span className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] px-2.5 py-1 rounded-full bg-[#0B0914]/85 border border-[#4B3D78] text-[#C4B0FF] tabular-nums">
                        {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                      </span>
                      <span className="w-9 h-9 rounded-full bg-[#6D4BD6] group-hover:bg-[#8C6BF2] text-white flex items-center justify-center transition-colors">
                        <Play aria-hidden="true" className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </span>
                    </span>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Right Flanking Chevron */}
        {slides.length > 1 && (
          <button
            type="button"
            onClick={next}
            aria-label="Sorotan berikutnya"
            className="hidden md:inline-flex shrink-0 w-11 h-11 rounded-full items-center justify-center bg-[#1A1430] border border-[#3E3266] text-[#C4B0FF] hover:bg-[#2A2247] hover:text-white transition-colors"
          >
            <ChevronRight aria-hidden="true" className="w-6 h-6" />
          </button>
        )}
      </div>
    </section>
  );
}
