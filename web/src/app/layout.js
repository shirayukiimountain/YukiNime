import Link from 'next/link';
import Navbar from '@/components/Navbar';
import BrandLogo from '@/components/BrandLogo';
import { getActiveProvider } from '@/lib/provider-server';
import './globals.css';

export const metadata = {
  title: {
    default: 'YUKIANIME',
    template: '%s | YUKIANIME',
  },
  description: 'Nonton anime dan donghua sub Indo di YUKIANIME.',
  referrer: 'no-referrer',
};

export default async function RootLayout({ children }) {
  const activeProvider = await getActiveProvider();
  return (
    <html lang="id" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#0B0914] text-[#F4F0FC] font-sans selection:bg-[#6D4BD6] selection:text-white flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#F4F0FC] focus:text-[#0B0914] focus:font-medium focus:text-sm"
        >
          Langsung ke konten utama
        </a>

        <Navbar initialProvider={activeProvider} />

        <main
          id="main-content"
          className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
        >
          {children}
        </main>

        {/* Subtle nocturnal Japanese rooftop & Torii skyline sign-off above footer */}
        <div aria-hidden="true" className="w-full overflow-hidden mt-12 leading-none">
          <img
            src="/art/footer-skyline.svg"
            alt=""
            width={1440}
            height={120}
            loading="lazy"
            className="w-full h-16 sm:h-24 object-cover object-bottom block"
          />
        </div>

        <footer className="border-t border-[#2C234B] bg-[#110D1F]">
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
            <BrandLogo size="sm" />

            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#C6BCE0]"
            >
              <Link href="/catalog/ongoing" className="hover:text-[#F4F0FC] transition-colors py-1">
                Ongoing
              </Link>
              <Link href="/catalog/finished" className="hover:text-[#F4F0FC] transition-colors py-1">
                Tamat
              </Link>
              <Link href="/catalog/movie" className="hover:text-[#F4F0FC] transition-colors py-1">
                Movie
              </Link>
              <Link href="/schedule" className="hover:text-[#F4F0FC] transition-colors py-1">
                Jadwal
              </Link>
              <Link href="/genres" className="hover:text-[#F4F0FC] transition-colors py-1">
                Genre
              </Link>
            </nav>

            <div className="font-mono text-[11px] text-[#A396C4]">
              shirayuki
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
