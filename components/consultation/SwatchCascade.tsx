// The page-turn between scenes: gold-edged fabric swatch cards fall into place,
// hold for a breath, then drift away. Decorative.

import "./scenery.css";

const CLOTHS = ["#e9dcc3", "#dcc7a6", "#eee6d6", "#d9c2b4", "#cfd0bd", "#e6d3b0"];

// A deterministic scatter: a loose 6 x 5 grid with jitter.
const CARDS = Array.from({ length: 30 }, (_, i) => {
  const col = i % 6;
  const row = Math.floor(i / 6);
  const j = (n: number) => ((i * n) % 17) - 8;
  return {
    left: col * 18 - 6 + j(7) * 0.6,
    top: row * 22 - 8 + j(5) * 0.7,
    tilt: j(11) * 4.5,
    fromX: (col < 3 ? -1 : 1) * (50 + ((i * 13) % 30)),
    fromY: (row < 2 ? -1 : 1) * (40 + ((i * 7) % 30)),
    delay: ((i * 11) % 30) * 16,
    cloth: CLOTHS[i % CLOTHS.length],
  };
});

export function SwatchCascade({ mark = "FitCheck Atelier", print }: { mark?: string; print?: string }) {
  return (
    <div className={print ? `pc-cascade pc-cascade-${print}` : "pc-cascade"} aria-hidden="true">
      {CARDS.map((c, i) => (
        <span
          key={i}
          className="pc-card-fall"
          style={{
            left: `${c.left}%`,
            top: `${c.top}%`,
            background: c.cloth,
            animationDelay: `${c.delay}ms`,
            ["--tilt" as string]: `${c.tilt}deg`,
            ["--fx" as string]: `${c.fromX}vw`,
            ["--fy" as string]: `${c.fromY}vh`,
          }}
        >
          <svg viewBox="0 0 80 100">
            <rect x="6" y="6" width="68" height="88" rx="3" fill="none" stroke="#b9944f" strokeWidth="2.6" strokeDasharray="1 4" strokeLinecap="round" />
            <rect x="12" y="12" width="56" height="76" fill="none" stroke="#b9944f" strokeWidth="1" />
            <g fill="none" stroke="#8a7458" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M32 40c-4-10-2-18 2-16s5 7 5 12M48 40c4-10 2-18-2-16s-5 7-5 12" />
              <path d="M30 50c0-10 4-15 10-15s10 5 10 15-4 14-10 14-10-4-10-14ZM36 50h2M42 50h2M38 57q2 2 4 0" />
              <path d="M22 76q18-12 36 0" />
            </g>
          </svg>
        </span>
      ))}
      <span className="pc-cascade-mark">{mark}</span>
    </div>
  );
}
