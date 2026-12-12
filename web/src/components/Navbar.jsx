'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bookmark, Loader2, Search, Menu, X } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import SearchPalette from '@/components/SearchPalette';
import { getWatchlist, subscribeStorage } from '@/lib/storage';
import { PROVIDER_COOKIE, PROVIDERS, normalizeProvider } from '@/lib/providers';

const NAV_ITEMS = [
  { href: '/', label: 'Beranda', match: (p) => p === '/' },
  { href: '/catalog/ongoing', label: 'Ongoing', match: (p) => p.startsWith('/catalog/ongoing') },
  { href: '/catalog/finished', label: 'Tamat', match: (p) => p.startsWith('/catalog/finished') },
  { href: '/catalog/movie', label: 'Movie', match: (p) => p.startsWith('/catalog/movie') },
  { href: '/schedule', label: 'Jadwal', match: (p) => p.startsWith('/schedule') },
  { href: '/genres', label: 'Genre', match: (p) => p.startsWith('/genre') },
];

export default function Navbar({ initialProvider = 'kuramanime' }) {
  const pathname = usePathname();
  const [provider, setProvider] = useState(normalizeProvider(initialProvider));
  const [switchingTo, setSwitchingTo] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [watchlistCount, setWatchlistCount] = useState(0);
  const searchBtnRef = useRef(null);
  const menuBtnRef = useRef(null);

  useEffect(() => {
    setProvider(normalizeProvider(initialProvider));
  }, [initialProvider]);

  useEffect(() => {
    setWatchlistCount(getWatchlist().length);
    return subscribeStorage(() => {
      setWatchlistCount(getWatchlist().length);
    });
  }, []);

  useEffect(() => {
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName;
      const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }
      if (e.key === '/' && !inField && !searchOpen) {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (e.key === 'Escape' && mobileOpen) {
        setMobileOpen(false);
        menuBtnRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, searchOpen]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function closeSearch() {
    setSearchOpen(false);
    setTimeout(() => searchBtnRef.current?.focus(), 0);
  }

  async function selectProvider(nextId) {
    const normalized = normalizeProvider(nextId);
    if (normalized === provider || switchingTo) return;
    setSwitchingTo(normalized);
    setProvider(normalized);

    if (typeof document !== 'undefined') {
      document.cookie = `${PROVIDER_COOKIE}=${normalized}; path=/; max-age=31536000; samesite=lax`;
    }

    try {
      await fetch('/api/provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: normalized }),
      });
    } catch {
      // client cookie fallback already set above
    }

    let targetUrl = '/';
    if (pathname.startsWith('/anime/') || pathname.startsWith('/genre/')) {
      targetUrl = '/';
    } else if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('page');
      if (pathname === '/search') {
        url.searchParams.set('provider', normalized);
      } else {
        url.searchParams.delete('provider');
      }
      targetUrl = `${url.pathname}${url.search}`;
    }

    window.location.assign(targetUrl);
  }

  const isWatchlist = pathname.startsWith('/watchlist');

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#0B0914]/88 backdrop-blur-md border-b border-[#2C234B]/80">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            aria-label="Beranda YUKIANIME"
            className="flex items-center shrink-0 group py-1"
          >
            <BrandLogo size="md" />
          </Link>

          <nav className="hidden xl:flex items-center gap-2" aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative px-3.5 py-2 text-[14px] transition-colors ${
                    active
                      ? 'text-[#F4F0FC] font-bold'
                      : 'text-[#C6BCE0] hover:text-[#F4F0FC] font-medium'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-[#9B7EF4]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {/* Dual Provider Pill Switcher */}
            <div
              role="group"
              aria-label="Pilih provider katalog"
              className="hidden sm:inline-flex items-center h-10 p-1 rounded-full bg-[#151126] border border-[#3E3266]"
            >
              {PROVIDERS.map((p) => {
                const active = provider === p.id;
                const loading = switchingTo === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={Boolean(switchingTo)}
                    onClick={() => selectProvider(p.id)}
                    aria-pressed={active}
                    title={p.description}
                    className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full font-mono text-[11px] transition-colors ${
                      active
                        ? 'bg-[#6D4BD6] text-white font-semibold'
                        : 'text-[#C6BCE0] hover:text-[#F4F0FC]'
                    } disabled:opacity-70`}
                  >
                    {loading && <Loader2 aria-hidden="true" className="w-3 h-3 animate-spin" />}
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Instant Search Pill Trigger */}
            <button
              ref={searchBtnRef}
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Buka pencarian cepat"
              className="inline-flex items-center justify-between gap-2.5 h-10 px-3.5 sm:w-44 lg:w-48 rounded-full bg-[#151126] border border-[#3E3266] text-[#A396C4] hover:text-[#F4F0FC] hover:border-[#6D4BD6] transition-colors"
            >
              <span className="inline-flex items-center gap-2 text-xs truncate">
                <Search aria-hidden="true" className="w-4 h-4 shrink-0 text-[#C4B0FF]" />
                <span className="hidden sm:inline truncate">
                  {provider === 'anichin' ? 'Cari donghua...' : 'Cari anime...'}
                </span>
              </span>
              <kbd
                aria-hidden="true"
                className="hidden sm:inline-flex items-center px-1.5 h-5 rounded-full border border-[#3E3266] font-mono text-[10px] text-[#A396C4]"
              >
                /
              </kbd>
            </button>

            {/* Watchlist Pill */}
            <Link
              href="/watchlist"
              aria-current={isWatchlist ? 'page' : undefined}
              aria-label="Daftar Saya"
              className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full border text-xs font-semibold transition-colors ${
                isWatchlist
                  ? 'bg-[#6D4BD6] border-[#8C6BF2] text-white'
                  : 'bg-[#1F1936] border-[#4B3D78] text-[#F4F0FC] hover:bg-[#2A2247]'
              }`}
            >
              <Bookmark aria-hidden="true" className="w-4 h-4" />
              <span className="hidden md:inline">Daftar</span>
              {watchlistCount > 0 && (
                <span className="font-mono text-[10.5px] tabular-nums px-1.5 py-0.5 rounded-full bg-[#0B0914]/60 text-[#F4F0FC]">
                  {watchlistCount}
                </span>
              )}
            </Link>

            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-panel"
              aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              className="xl:hidden inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#3E3266] bg-[#151126] text-[#F4F0FC] hover:bg-[#241C3D] transition-colors"
            >
              {mobileOpen ? (
                <X aria-hidden="true" className="w-5 h-5" />
              ) : (
                <Menu aria-hidden="true" className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            id="mobile-nav-panel"
            className="xl:hidden border-t border-[#2C234B] bg-[#130F22] px-4 py-4 space-y-3"
          >
            <div className="sm:hidden space-y-1.5">
              <p className="font-mono text-[10.5px] text-[#A396C4]">SUMBER KATALOG</p>
              <div
                role="group"
                aria-label="Pilih provider katalog seluler"
                className="grid grid-cols-2 gap-2"
              >
                {PROVIDERS.map((p) => {
                  const active = provider === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={Boolean(switchingTo)}
                      onClick={() => selectProvider(p.id)}
                      aria-pressed={active}
                      className={`min-h-[44px] px-3 rounded-full border font-mono text-xs transition-colors ${
                        active
                          ? 'bg-[#6D4BD6] border-[#8C6BF2] text-white font-semibold'
                          : 'bg-[#1B1530] border-[#322854] text-[#C6BCE0] hover:text-[#F4F0FC]'
                      }`}
                    >
                      {p.label} ({p.shortLabel})
                    </button>
                  );
                })}
              </div>
            </div>

            <nav aria-label="Navigasi seluler" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[...NAV_ITEMS, { href: '/watchlist', label: 'Daftar Saya', match: (p) => p.startsWith('/watchlist') }].map(
                (item) => {
                  const active = item.match(pathname);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={`min-h-[44px] flex items-center justify-center px-3 rounded-full text-sm border transition-colors ${
                        active
                          ? 'bg-[#6D4BD6] border-[#8C6BF2] text-white font-semibold'
                          : 'bg-[#1B1530] border-[#322854] text-[#C6BCE0] hover:text-[#F4F0FC]'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                }
              )}
            </nav>
          </div>
        )}
      </header>

      <SearchPalette open={searchOpen} onClose={closeSearch} provider={provider} />
    </>
  );
}
