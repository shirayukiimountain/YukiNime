import Link from 'next/link';
import { getScheduleData } from '@/lib/scraper';
import { getActiveProvider } from '@/lib/provider-server';
import { getProviderMeta } from '@/lib/providers';
import { SCHEDULE_DAYS } from '@/lib/constants';
import AnimeGrid from '@/components/AnimeGrid';
import Pagination from '@/components/Pagination';
import PageHeaderBanner from '@/components/PageHeaderBanner';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Jadwal Rilis',
};

export default async function SchedulePage({ searchParams }) {
  const sp = await searchParams;
  const provider = await getActiveProvider(sp?.provider);
  const providerMeta = getProviderMeta(provider);
  const day = typeof sp?.day === 'string' ? sp.day : 'all';
  const page = Math.max(1, Number.parseInt(String(sp?.page || '1'), 10) || 1);

  const result = await getScheduleData({ provider, day, page });

  return (
    <section className="space-y-6">
      <PageHeaderBanner
        eyebrow={providerMeta.label.toUpperCase()}
        title="Jadwal Rilis"
        subtitle={
          result.pagination.total_pages > 1
            ? `${result.data.length} judul · Hal. ${result.pagination.current_page}/${result.pagination.total_pages}`
            : `${result.data.length} judul`
        }
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {SCHEDULE_DAYS.filter((d) => !(provider === 'anichin' && d.id === 'random')).map((d) => {
            const active = result.request.day === d.id;
            return (
              <Link
                key={d.id}
                href={d.id === 'all' ? '/schedule' : `/schedule?day=${d.id}`}
                aria-current={active ? 'page' : undefined}
                className={`shrink-0 min-h-[40px] inline-flex items-center px-3 rounded-[14px] text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-[#6D4BD6] border-[#8C6BF2] text-white font-semibold'
                    : 'bg-[#1B1530]/90 border-[#4B3D78] text-[#F4F0FC] hover:bg-[#2A2247]'
                }`}
              >
                {d.label}
              </Link>
            );
          })}
        </div>
      </PageHeaderBanner>

      <AnimeGrid
        items={result.data}
        emptyTitle="Tidak ada jadwal tayang hari ini."
        emptyHint="Pilih hari lain di atas."
        emptyActionHref="/schedule"
        emptyActionLabel="Lihat Semua Hari"
      />

      <Pagination
        pagination={result.pagination}
        buildPageHref={(p) => `/schedule?day=${result.request.day}&page=${p}`}
      />
    </section>
  );
}
