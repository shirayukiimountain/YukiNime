import Link from 'next/link';
import { getSearchData } from '@/lib/scraper';
import { getActiveProvider } from '@/lib/provider-server';
import { PROVIDERS, getProviderMeta } from '@/lib/providers';
import { ORDER_OPTIONS } from '@/lib/constants';
import AnimeGrid from '@/components/AnimeGrid';
import Pagination from '@/components/Pagination';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const q = typeof sp?.q === 'string' ? sp.q.trim() : '';
  return { title: q ? `Pencarian: ${q}` : 'Pencarian' };
}

export default async function SearchPage({ searchParams }) {
  const sp = await searchParams;
  const provider = await getActiveProvider(sp?.provider);
  const providerMeta = getProviderMeta(provider);
  const query = typeof sp?.q === 'string' ? sp.q.trim() : '';
  const orderBy = typeof sp?.order === 'string' ? sp.order : 'latest';
  const page = Math.max(1, Number.parseInt(String(sp?.page || '1'), 10) || 1);

  if (!query) {
    return (
      <section className="space-y-6">
        <div className="pb-4 border-b border-[#322854]">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F0FC]">
            Pencarian
          </h1>
          <p className="text-xs text-[#A396C4] mt-1">
            Ketik judul di kotak pencarian atas atau tekan /.
          </p>
        </div>
        <AnimeGrid
          items={[]}
          emptyTitle="Belum ada kata kunci."
          emptyHint="Ketik judul anime atau donghua yang ingin dicari."
          emptyActionHref="/catalog/ongoing"
          emptyActionLabel="Lihat Ongoing"
        />
      </section>
    );
  }

  const result = await getSearchData({ provider, query, orderBy, page });

  return (
    <section className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#322854]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F0FC]">
              Hasil untuk &ldquo;{query}&rdquo;
            </h1>
            <p className="text-xs text-[#A396C4] mt-1 font-mono tabular-nums">
              {providerMeta.label} · Halaman {result.pagination.current_page} dari{' '}
              {result.pagination.total_pages} · {result.data.length} judul ditemukan
            </p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {ORDER_OPTIONS.map((opt) => {
              const active = result.request.order_by === opt.id;
              return (
                <Link
                  key={opt.id}
                  href={`/search?q=${encodeURIComponent(query)}&order=${opt.id}&provider=${provider}`}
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

        {/* Switch search results between Kuramanime and Anichin */}
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-[#A396C4]">SUMBER:</span>
          {PROVIDERS.map((p) => {
            const active = provider === p.id;
            return (
              <Link
                key={p.id}
                href={`/search?q=${encodeURIComponent(query)}&order=${orderBy}&provider=${p.id}`}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[36px] inline-flex items-center px-3 rounded-[14px] border font-mono text-xs transition-colors ${
                  active
                    ? 'bg-[#6D4BD6] border-[#8C6BF2] text-white font-semibold'
                    : 'bg-[#151126] border-[#322854] text-[#C6BCE0] hover:text-[#F4F0FC]'
                }`}
              >
                {p.label} ({p.shortLabel})
              </Link>
            );
          })}
        </div>
      </div>

      <AnimeGrid
        items={result.data}
        emptyTitle={`Tidak ada hasil untuk "${query}".`}
        emptyHint="Coba ganti sumber di atas atau pakai kata kunci yang lebih pendek."
        emptyActionHref="/catalog/ongoing"
        emptyActionLabel="Lihat Ongoing"
      />

      <Pagination
        pagination={result.pagination}
        buildPageHref={(p) =>
          `/search?q=${encodeURIComponent(query)}&order=${result.request.order_by}&provider=${provider}&page=${p}`
        }
      />
    </section>
  );
}
