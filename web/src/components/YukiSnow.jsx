const FLAKES = [
  { left: '6%', size: 2.5, delay: '-2s', dur: '11s', drift: '18px', opacity: 0.42 },
  { left: '14%', size: 1.8, delay: '-7s', dur: '14s', drift: '-14px', opacity: 0.3 },
  { left: '22%', size: 3, delay: '-4s', dur: '12.5s', drift: '22px', opacity: 0.48 },
  { left: '31%', size: 2, delay: '-9s', dur: '15s', drift: '-18px', opacity: 0.34 },
  { left: '39%', size: 2.6, delay: '-1.5s', dur: '10.5s', drift: '15px', opacity: 0.4 },
  { left: '47%', size: 1.6, delay: '-6s', dur: '13.5s', drift: '-12px', opacity: 0.28 },
  { left: '54%', size: 3.2, delay: '-3.2s', dur: '11.5s', drift: '20px', opacity: 0.5 },
  { left: '61%', size: 2, delay: '-8.5s', dur: '16s', drift: '-16px', opacity: 0.32 },
  { left: '68%', size: 2.4, delay: '-0.8s', dur: '12s', drift: '14px', opacity: 0.44 },
  { left: '74%', size: 1.8, delay: '-5.4s', dur: '14.5s', drift: '-15px', opacity: 0.3 },
  { left: '80%', size: 3, delay: '-2.6s', dur: '10.8s', drift: '20px', opacity: 0.52 },
  { left: '85%', size: 2.2, delay: '-10s', dur: '13.2s', drift: '-12px', opacity: 0.38 },
  { left: '90%', size: 2.8, delay: '-4.8s', dur: '11.8s', drift: '16px', opacity: 0.46 },
  { left: '95%', size: 1.8, delay: '-7.6s', dur: '15.2s', drift: '-14px', opacity: 0.32 },
  { left: '27%', size: 2.2, delay: '-11s', dur: '13.8s', drift: '12px', opacity: 0.35 },
  { left: '64%', size: 2.6, delay: '-6.3s', dur: '12.2s', drift: '-18px', opacity: 0.4 },
  { left: '77%', size: 2, delay: '-3.9s', dur: '14.2s', drift: '16px', opacity: 0.36 },
  { left: '92%', size: 2.2, delay: '-9.1s', dur: '12.8s', drift: '-10px', opacity: 0.4 },
];

export default function YukiSnow({ density = 'hero' }) {
  const list = density === 'banner' ? FLAKES.slice(0, 12) : FLAKES;

  return (
    <div
      aria-hidden="true"
      className="yuki-snow-layer pointer-events-none absolute inset-0 overflow-hidden z-[5]"
    >
      {list.map((f, idx) => (
        <span
          key={idx}
          className="yuki-flake"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            animationDelay: f.delay,
            animationDuration: f.dur,
            '--yuki-drift': f.drift,
            '--yuki-opacity': f.opacity,
          }}
        />
      ))}
    </div>
  );
}
