// Gold line-work sparkles and a drifting moon: decorative, pointer-transparent.
// Positions are fixed so the layout is identical on every visit.

const STARS: { x: number; y: number; s: number; d: number }[] = [
  { x: 8, y: 12, s: 46, d: 0 }, { x: 86, y: 8, s: 34, d: 1.2 }, { x: 74, y: 44, s: 22, d: 2.1 },
  { x: 16, y: 70, s: 28, d: 0.6 }, { x: 92, y: 66, s: 40, d: 1.8 }, { x: 52, y: 18, s: 14, d: 2.6 },
  { x: 36, y: 84, s: 18, d: 3.1 }, { x: 62, y: 74, s: 12, d: 0.9 },
];

function Star({ s }: { s: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 0 L22 18 L40 20 L22 22 L20 40 L18 22 L0 20 L18 18 Z" fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinejoin="round" />
      <circle cx="20" cy="20" r="1.6" fill="currentColor" />
    </svg>
  );
}

export function Sparkles() {
  return (
    <div className="pc-sparkles" aria-hidden="true">
      <svg className="pc-moon" viewBox="0 0 200 200">
        <defs>
          <radialGradient id="pc-moon-g" cx="40%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#f6e3b8" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#e8c894" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#d9b07a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="92" fill="url(#pc-moon-g)" />
        <circle cx="100" cy="100" r="78" fill="none" stroke="#b98e4f" strokeWidth="0.8" strokeDasharray="2 6" />
      </svg>
      {STARS.map((st, i) => (
        <span key={i} className="pc-star" style={{ left: `${st.x}%`, top: `${st.y}%`, animationDelay: `${st.d}s` }}>
          <Star s={st.s} />
        </span>
      ))}
    </div>
  );
}
