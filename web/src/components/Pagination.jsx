import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function buildPageRange(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) out.push('...');
    out.push(sorted[i]);
  }
  return out;
}

export default function Pagination({ pagination, buildPageHref }) {
  if (!pagination || pagination.total_pages <= 1) return null;
  const { current_page: current, total_pages: total, has_prev, has_next } = pagination;
  const range = buildPageRange(current, total);

  return (
    <nav
      aria-label="Navigasi halaman"
      className="mt-12 pt-6 border-t border-[#322854] flex flex-col sm:flex-row items-center justify-between gap-4"
    >
      <p className="font-mono text-xs text-[#A396C4] tabular-nums">
        Halaman <span className="text-[#F4F0FC]">{current}</span> dari{' '}
        <span className="text-[#F4F0FC]">{total}</span>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {has_prev ? (
          <Link
            href={buildPageHref(current - 1)}
            className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-[14px] border border-[#4B3D78] bg-[#1B1530] text-xs text-[#F4F0FC] hover:bg-[#2A2247] transition-colors"
          >
            <ChevronLeft aria-hidden="true" className="w-3.5 h-3.5" />
            Sebelumnya
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-[14px] border border-[#292045] text-xs text-[#6D6191]"
          >
            <ChevronLeft aria-hidden="true" className="w-3.5 h-3.5" />
            Sebelumnya
          </span>
        )}

        <div className="flex items-center gap-1 mx-1">
          {range.map((entry, idx) =>
            entry === '...' ? (
              <span
                key={`e-${idx}`}
                className="w-9 h-10 inline-flex items-center justify-center font-mono text-xs text-[#A396C4]"
              >
                ...
              </span>
            ) : entry === current ? (
              <span
                key={entry}
                aria-current="page"
                className="w-10 h-10 inline-flex items-center justify-center rounded-[14px] bg-[#6D4BD6] text-white font-mono text-xs font-semibold tabular-nums"
              >
                {entry}
              </span>
            ) : (
              <Link
                key={entry}
                href={buildPageHref(entry)}
                className="w-10 h-10 inline-flex items-center justify-center rounded-[14px] border border-transparent text-[#C6BCE0] hover:text-[#F4F0FC] hover:border-[#4B3D78] hover:bg-[#1B1530] font-mono text-xs tabular-nums transition-colors"
              >
                {entry}
              </Link>
            )
          )}
        </div>

        {has_next ? (
          <Link
            href={buildPageHref(current + 1)}
            className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-[14px] border border-[#4B3D78] bg-[#1B1530] text-xs text-[#F4F0FC] hover:bg-[#2A2247] transition-colors"
          >
            Berikutnya
            <ChevronRight aria-hidden="true" className="w-3.5 h-3.5" />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-[14px] border border-[#292045] text-xs text-[#6D6191]"
          >
            Berikutnya
            <ChevronRight aria-hidden="true" className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
    </nav>
  );
}
