import Link from 'next/link';
import { getGenresData } from '@/lib/scraper';
import { getActiveProvider } from '@/lib/provider-server';
import { getProviderMeta } from '@/lib/providers';
import PageHeaderBanner from '@/components/PageHeaderBanner';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Daftar Genre',
};

export default async function GenresPage({ searchParams }) {
  const sp = await searchParams;
  const provider = await getActiveProvider(sp?.provider);
  const providerMeta = getProviderMeta(provider);
  const result = await getGenresData({ provider });

  return (
    <section className="space-y-6">
      <PageHeaderBanner
        eyebrow={providerMeta.label.toUpperCase()}
        title="Genre"
        subtitle={`${result.data.length} genre`}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
        {result.data.map((g, idx) => (
          <Link
            key={g.slug}
            href={`/genre/${encodeURIComponent(g.slug)}?provider=${provider}`}
            className="group min-h-[46px] flex items-center justify-between px-3.5 py-2.5 rounded-[14px] bg-[#1B1530] border border-[#322854] hover:border-[#8C6BF2] hover:bg-[#2A2247] transition-colors"
          >
            <span className="text-sm text-[#F4F0FC] truncate">{g.name}</span>
            <span className="font-mono text-[11px] text-[#A396C4] group-hover:text-[#C4B0FF] ml-2 tabular-nums">
              {typeof g.count === 'number' ? g.count : String(idx + 1).padStart(2, '0')}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
