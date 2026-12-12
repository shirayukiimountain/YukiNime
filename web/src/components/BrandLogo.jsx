export function BrandMark({ className = 'w-8 h-8' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="9"
        className="fill-[#1F1936] stroke-[#4B3D78] group-hover:stroke-[#8C6BF2] transition-colors"
        strokeWidth="1.2"
      />
      <path d="M7.2 8.2H11.2L16 16.2V24.2H12.6V17.2L7.2 8.2Z" fill="#F4F0FC" />
      <path
        d="M17.8 8.4L25.4 13.1L17.8 17.8V8.4Z"
        className="fill-[#8C6BF2] group-hover:fill-[#C4B0FF] transition-colors"
      />
    </svg>
  );
}

export default function BrandLogo({ size = 'md', showWordmark = true }) {
  const markSize = size === 'sm' ? 'w-6 h-6' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-[13px]' : 'text-[15px]';

  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandMark className={`${markSize} shrink-0`} />
      {showWordmark && (
        <span className={`font-display ${textSize} tracking-[0.1em] leading-none select-none`}>
          <span className="font-bold text-[#F4F0FC]">YUKI</span>
          <span className="font-medium text-[#C4B0FF]">ANIME</span>
        </span>
      )}
    </span>
  );
}
