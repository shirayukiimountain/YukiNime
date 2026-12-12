import Link from 'next/link';
import { getCatalogData } from '@/lib/scraper';
import { getActiveProvider } from '@/lib/provider-server';
import { getProviderMeta } from '@/lib/providers';
import { CATALOG_KINDS, ORDER_OPTIONS } from '@/lib/constants';
import AnimeGrid from '@/components/AnimeGrid';
import Pagination from '@/components/Pagination';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { kind } = await params;
  const match = CATALOG_KINDS.find((k) => k.id === kind);
  return { title: match ? match.label : 'Katalog' };
}

export default async function CatalogPage({ params, searchParams }) {
  const { kind } = await params;
  const sp = await searchParams;
  const provider = await getActiveProvider(sp?.provider);
  const providerMeta = getProviderMeta(provider);
  const orderBy = typeof sp?.order === 'string' ? sp.order : 'updated';
  const page = Math.max(1, Number.parseInt(String(sp?.page || '1'), 10) || 1);

  const result = await getCatalogData({ provider, kind, orderBy, page });

  return (
    <section className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#322854]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F0FC]">
              {result.meta.heading || kind}
            </h1>
            <p className="text-xs text-[#A396C4] mt-1 font-mono tabular-nums">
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
                  href={`/catalog/${encodeURIComponent(result.request.kind)}?order=${opt.id}`}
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

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {CATALOG_KINDS.map((k) => {
            const active = result.request.kind === k.id;
            return (
              <Link
                key={k.id}
                href={`/catalog/${k.id}`}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 min-h-[36px] inline-flex items-center px-3 rounded-[14px] text-xs border transition-colors ${
                  active
                    ? 'bg-[#6D4BD6] border-[#8C6BF2] text-white font-semibold'
                    : 'bg-[#151126] border-[#322854] text-[#C6BCE0] hover:text-[#F4F0FC]'
                }`}
              >
                {k.label}
              </Link>
            );
          })}
        </div>
      </div>

      <AnimeGrid items={result.data} />

      <Pagination
        pagination={result.pagination}
        buildPageHref={(p) =>
          `/catalog/${encodeURIComponent(result.request.kind)}?order=${result.request.order_by}&page=${p}`
        }
      />
    </section>
  );
}
