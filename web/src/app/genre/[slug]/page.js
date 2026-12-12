import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getByGenreData } from '@/lib/scraper';
import { getActiveProvider } from '@/lib/provider-server';
import { getProviderMeta } from '@/lib/providers';
import { ORDER_OPTIONS } from '@/lib/constants';
import AnimeGrid from '@/components/AnimeGrid';
import Pagination from '@/components/Pagination';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const label = slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return { title: `Genre: ${label}` };
}

export default async function GenreDetailPage({ params, searchParams }) {
  const { slug } = await params;
  const sp = await searchParams;
  const provider = await getActiveProvider(sp?.provider);
  const providerMeta = getProviderMeta(provider);
  const orderBy = typeof sp?.order === 'string' ? sp.order : 'updated';
  const page = Math.max(1, Number.parseInt(String(sp?.page || '1'), 10) || 1);

  const result = await getByGenreData({ provider, slug, orderBy, page });

  return (
    <section className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#322854]">
        <div className="space-y-1">
          <Link
            href="/genres"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-[#C4B0FF] hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
            Semua Genre
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F0FC]">
            {result.meta.heading || slug}
          </h1>
          <p className="text-xs text-[#A396C4] font-mono tabular-nums">
            {providerMeta.label} · Halaman {result.pagination.current_page} dari{' '}
            {result.pagination.total_pages} · {result.data.length} judul
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {ORDER_OPTIONS.map((opt) => {
            const active = result.request.order_by === opt.id;
            return (
              <Link
                key={opt.id}
                href={`/genre/${encodeURIComponent(result.request.slug)}?order=${opt.id}&provider=${provider}`}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 min-h-[38px] inline-flex items-center px-3 rounded-[14px] text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-[#F4F0FC] border-[#F4F0FC] text-[#0B0914] font-semibold'
                    : 'bg-[#1B1530] border-[#322854] text-[#C6BCE0] hover:text-[#F4F0FC] hover:border-[#5E4D94]'
                }`}
              >
                {opt.label}
              </Link>
            );
          })}
        </div>
      </div>

      <AnimeGrid items={result.data} />

      <Pagination
        pagination={result.pagination}
        buildPageHref={(p) =>
          `/genre/${encodeURIComponent(result.request.slug)}?order=${result.request.order_by}&provider=${provider}&page=${p}`
        }
      />
    </section>
  );
}
