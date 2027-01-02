export default function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="lg-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0d3a33" />
          <stop offset="1" stopColor="#03100e" />
        </linearGradient>
        <linearGradient id="lg-ln" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5dfbe0" />
          <stop offset="1" stopColor="#17c9a8" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill="url(#lg-bg)" />
      <rect x="1" y="1" width="62" height="62" rx="14" fill="none" stroke="#1de9c4" strokeOpacity=".35" strokeWidth="1.5" />
      <path
        d="M22 15 V49 M22 15 H35 a9 9 0 0 1 0 18 H22 M22 33 H37 a8 8 0 0 1 0 16 H22"
        fill="none"
        stroke="url(#lg-ln)"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
