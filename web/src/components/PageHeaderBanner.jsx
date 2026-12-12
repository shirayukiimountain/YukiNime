import YukiSnow from '@/components/YukiSnow';

export default function PageHeaderBanner({ title, subtitle, eyebrow = null, children = null }) {
  return (
    <div className="relative overflow-hidden rounded-[24px] border border-[#4B3D78] bg-gradient-to-br from-[#372A61] via-[#221A40] to-[#151126] min-h-[148px] sm:min-h-[164px] flex items-end">
      <img
        src="/art/header-nocturne.jpg"
        alt=""
        aria-hidden="true"
        width={1280}
        height={720}
        fetchPriority="high"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-35 mix-blend-luminosity"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -bottom-16 w-72 h-72 rounded-full bg-[#8C6BF2]/24"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#130E26]/92 via-[#1B1434]/75 to-transparent"
      />

      <YukiSnow density="banner" />

      <div className="relative z-10 w-full p-5 sm:p-7 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          {eyebrow && (
            <p className="font-mono text-[11px] text-[#C4B0FF]">{eyebrow}</p>
          )}
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F0FC]">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-[#C6BCE0] font-mono tabular-nums">{subtitle}</p>
          )}
        </div>

        {children && <div className="shrink-0 max-w-full">{children}</div>}
      </div>
    </div>
  );
}
