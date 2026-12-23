// The page-turn between scenes: gold-edged fabric swatch cards fly in, hold for a
// breath, then fly on out the other side. Each turn comes from a different side,
// and the turns speed up a little as you go so the story keeps moving. Decorative.

import { cascadeTiming } from "@/lib/cascade";
import "./scenery.css";

export { cascadeTiming };

const CLOTHS = ["#e9dcc3", "#dcc7a6", "#eee6d6", "#d9c2b4", "#cfd0bd", "#e6d3b0"];

// The order the turns come in: from the left, top, right, bottom, the corners, then split.
const MODES = ["left", "top", "right", "bottom", "corners", "split"] as const;
type Mode = (typeof MODES)[number];

function from(mode: Mode, col: number, row: number, i: number): [number, number] {
  const far = 60 + ((i * 13) % 30); // vw or vh beyond the screen
  const drift = ((i * 7) % 30) - 15; // a little sideways wobble
  switch (mode) {
    case "left":
      return [-far - 20, drift];
    case "right":
      return [far + 20, drift];
    case "top":
      return [drift, -far - 20];
    case "bottom":
      return [drift, far + 20];
    case "corners":
      return [(col < 3 ? -1 : 1) * far, (row < 3 ? -1 : 1) * far];
    case "split":
      return [(col < 3 ? -1 : 1) * (50 + ((i * 13) % 30)), (row < 2 ? -1 : 1) * (40 + ((i * 7) % 30))];
  }
}

export function SwatchCascade({ mark = "FitCheck Atelier", print, run = 1 }: { mark?: string; print?: string; run?: number }) {
  const mode = MODES[(Math.max(1, run) - 1) % MODES.length];
  const { speed, total } = cascadeTiming(run);
  const cards = Array.from({ length: 30 }, (_, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const j = (n: number) => ((i * n) % 17) - 8;
    const [fx, fy] = from(mode, col, row, i);
    // Cards nearest the side they come from land first, so the wave sweeps across.
    const order = mode === "left" ? col : mode === "right" ? 5 - col : mode === "top" ? row : mode === "bottom" ? 4 - row : (i * 11) % 30 / 5;
    return {
      left: col * 18 - 6 + j(7) * 0.6,
      top: row * 22 - 8 + j(5) * 0.7,
      tilt: j(11) * 4.5,
      fx,
      fy,
      delay: Math.round((order * 60 + ((i * 11) % 7) * 12) * speed),
      cloth: CLOTHS[i % CLOTHS.length],
    };
  });
  return (
    <div className={print ? `pc-cascade pc-cascade-${print}` : "pc-cascade"} style={{ ["--pc-dur" as string]: `${total}ms` }} data-mode={mode} aria-hidden="true">
      {cards.map((c, i) => (
        <span
          key={i}
          className="pc-card-fall"
          style={{
            left: `${c.left}%`,
            top: `${c.top}%`,
            background: c.cloth,
            animationDelay: `${c.delay}ms`,
            ["--tilt" as string]: `${c.tilt}deg`,
            ["--fx" as string]: `${c.fx}vw`,
            ["--fy" as string]: `${c.fy}vh`,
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
