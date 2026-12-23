"use client";

// A hand-drawn fitting-room scene for the home story. Ink and gold lines draw
// themselves in, the clothes on the rail sway and the "camera" moves as the
// story goes on. Pure SVG + CSS, so it costs nothing to load.

export type ScenePrint = "polka" | "leopard" | "tartan" | "breton";

const GOLD = "var(--st-gold)";
const INK = "var(--st-ink)";

function Sparkle({ x, y, s = 1, d = 0 }: { x: number; y: number; s?: number; d?: number }) {
  return (
    <g className="st-sparkle" style={{ animationDelay: `${d}s`, transformOrigin: `${x}px ${y}px` }}>
      <path d={`M${x} ${y - 16 * s} L${x + 2 * s} ${y - 2 * s} L${x + 16 * s} ${y} L${x + 2 * s} ${y + 2 * s} L${x} ${y + 16 * s} L${x - 2 * s} ${y + 2 * s} L${x - 16 * s} ${y} L${x - 2 * s} ${y - 2 * s}Z`} fill={GOLD} />
    </g>
  );
}

/** One hanger with a garment. `hook` is the point it swings from. */
function Hanger({ x, y, d, children }: { x: number; y: number; d: number; children: React.ReactNode }) {
  return (
    <g className="st-sway" style={{ animationDelay: `${d}s`, transformOrigin: `${x}px ${y}px` }}>
      <path className="st-draw" d={`M${x} ${y} q8 0 8 9 q0 8 -8 10 l-44 26 h88 l-44 -26`} fill="none" stroke={GOLD} strokeWidth="2.4" strokeLinejoin="round" />
      <g transform={`translate(${x} ${y + 45})`}>{children}</g>
    </g>
  );
}

export function StoryScene({ stage, print }: { stage: number; print: ScenePrint | null }) {
  const dressFill = print ? `url(#st-${print})` : "var(--st-wash-2)";
  return (
    <svg className="story-scene" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <filter id="st-wobble">
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="5" />
        </filter>
        <filter id="st-wash" x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="8" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="60" />
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <pattern id="st-polka" width="22" height="22" patternUnits="userSpaceOnUse">
          <rect width="22" height="22" fill="#f3e9dc" />
          <circle cx="6" cy="6" r="4" fill="#2b2523" />
          <circle cx="17" cy="17" r="4" fill="#2b2523" />
        </pattern>
        <pattern id="st-leopard" width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill="#e4bf86" />
          <ellipse cx="10" cy="10" rx="5" ry="4" fill="#9b6431" stroke="#2b1a0e" strokeWidth="2.4" strokeDasharray="6 3" />
          <ellipse cx="30" cy="28" rx="6" ry="4" fill="#9b6431" stroke="#2b1a0e" strokeWidth="2.4" strokeDasharray="6 3" />
          <ellipse cx="30" cy="6" rx="3" ry="2.4" fill="#2b1a0e" />
          <ellipse cx="8" cy="32" rx="3" ry="2.4" fill="#2b1a0e" />
        </pattern>
        <pattern id="st-tartan" width="36" height="36" patternUnits="userSpaceOnUse">
          <rect width="36" height="36" fill="#8f1f2b" />
          <rect x="0" y="12" width="36" height="10" fill="#1f3b2d" opacity="0.75" />
          <rect x="12" y="0" width="10" height="36" fill="#1f3b2d" opacity="0.75" />
          <rect x="0" y="16" width="36" height="2" fill="#e9c46a" opacity="0.9" />
          <rect x="16" y="0" width="2" height="36" fill="#e9c46a" opacity="0.9" />
        </pattern>
        <pattern id="st-breton" width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill="#f7f3ea" />
          <rect y="0" width="16" height="6" fill="#1d2f57" />
        </pattern>
      </defs>

      {/* Soft watercolour washes that drift */}
      <g filter="url(#st-wash)">
        <ellipse className="st-drift st-d1" cx="300" cy="640" rx="420" ry="170" fill="var(--st-wash-1)" />
        <ellipse className="st-drift st-d2" cx="1150" cy="300" rx="360" ry="140" fill="var(--st-wash-2)" />
        <ellipse className="st-drift st-d3" cx="760" cy="800" rx="600" ry="140" fill="var(--st-wash-1)" />
        <ellipse className="st-drift st-d2" cx="420" cy="200" rx="260" ry="90" fill="var(--st-wash-2)" />
      </g>

      <g className="st-camera" data-stage={stage}>
        <g filter="url(#st-wobble)">
          {/* Round mirror, like a moon */}
          <circle cx="330" cy="230" r="118" fill="var(--st-blush)" opacity="0.75" />
          <circle className="st-draw" cx="330" cy="230" r="124" fill="none" stroke={GOLD} strokeWidth="3" />
          <path className="st-shine" d="M262 180 l40 -40 M276 214 l70 -70" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity="0.7" />

          {/* Arched window behind the rail */}
          <path className="st-draw st-slow" d="M560 560 V300 a160 160 0 0 1 320 0 V560" fill="none" stroke={GOLD} strokeWidth="2.6" />
          <path className="st-draw st-slow" d="M720 140 V560 M560 360 H880" fill="none" stroke={GOLD} strokeWidth="1.4" opacity="0.6" />

          {/* Floor */}
          <path className="st-draw" d="M0 760 C300 742 520 770 760 756 S1200 744 1440 760" fill="none" stroke={INK} strokeWidth="1.6" opacity="0.5" />

          {/* Clothes rail */}
          <path className="st-draw" d="M420 470 H1040 M430 470 V760 M1030 470 V760 M400 760 H460 M1000 760 H1060" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />

          <Hanger x={520} y={470} d={0}>
            {/* shirt */}
            <path d="M-46 0 L-70 26 L-56 44 L-42 30 V120 H42 V30 L56 44 L70 26 L46 0 Q0 16 -46 0Z" fill="url(#st-breton)" stroke={INK} strokeWidth="2" />
          </Hanger>
          <Hanger x={640} y={470} d={0.7}>
            {/* the dress, filled with the reader's print */}
            <path className="st-dress" d="M-30 0 Q0 14 30 0 L40 60 Q42 70 36 74 L78 210 Q0 232 -78 210 L-36 74 Q-42 70 -40 60Z" fill={dressFill} stroke={INK} strokeWidth="2" />
          </Hanger>
          <Hanger x={790} y={470} d={1.4}>
            {/* coat */}
            <path d="M-50 0 L-62 200 H-6 L0 40 L6 200 H62 L50 0 Q0 18 -50 0Z" fill="var(--st-camel)" stroke={INK} strokeWidth="2" />
            <path d="M-50 0 L-76 150 L-62 154 M50 0 L76 150 L62 154" fill="none" stroke={INK} strokeWidth="2" />
          </Hanger>
          <Hanger x={930} y={470} d={2.1}>
            {/* skirt */}
            <path d="M-34 0 H34 L64 120 Q0 134 -64 120Z" fill="url(#st-tartan)" stroke={INK} strokeWidth="2" />
          </Hanger>

          {/* Dress form on the right */}
          <g className="st-float">
            <path className="st-draw" d="M1190 330 q-14 -26 0 -40 h60 q14 14 0 40 q40 30 30 120 q-6 50 -20 70 h-80 q-14 -20 -20 -70 q-10 -90 30 -120Z" fill="var(--st-wash-2)" stroke={GOLD} strokeWidth="2.6" />
            <path className="st-draw" d="M1220 520 V720 M1170 740 L1220 720 L1270 740" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          </g>

          {/* A stiletto on the floor */}
          <g className="st-float st-d2">
            <path d="M190 742 q30 -60 80 -50 q40 8 80 40 q14 12 0 14 h-56 q-20 -26 -50 -14 l-4 50 h-8 l-6 -46 q-18 12 -36 6Z" fill="#1a1514" />
            <path d="M200 740 q34 -40 70 -36" fill="none" stroke={GOLD} strokeWidth="2" />
          </g>

          {/* Shopping bag */}
          <g className="st-float st-d3">
            <path d="M1300 640 h100 l-8 120 h-84Z" fill="var(--st-blush)" stroke={INK} strokeWidth="2" />
            <path className="st-draw" d="M1325 640 q0 -40 25 -40 q25 0 25 40" fill="none" stroke={GOLD} strokeWidth="2.6" />
          </g>
        </g>

        <Sparkle x={120} y={110} s={1.6} d={0} />
        <Sparkle x={1320} y={200} s={1.8} d={0.8} />
        <Sparkle x={980} y={110} s={1} d={1.6} />
        <Sparkle x={560} y={90} s={0.7} d={2.2} />
        <Sparkle x={1100} y={600} s={0.9} d={1.1} />
        <Sparkle x={240} y={480} s={0.8} d={2.8} />
        <Sparkle x={1390} y={480} s={0.7} d={0.4} />
      </g>

      {/* Fabric swatches drifting up */}
      {(["polka", "leopard", "tartan", "breton", "polka", "leopard"] as const).map((p, i) => (
        <g key={i} className="st-swatch" style={{ animationDelay: `${i * 2.3}s` }}><rect x={140 + i * 230} y={920} width="34" height="34" rx="3" fill={`url(#st-${p})`} /></g>
      ))}
    </svg>
  );
}

/** The burst of swing tags that flies across between steps. */
export function TagBurst({ run }: { run: number }) {
  if (!run) return null;
  const prints: ScenePrint[] = ["polka", "leopard", "tartan", "breton"];
  return (
    <div className="tag-burst" key={run} aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          className={`tag-fly tag-${prints[i % 4]}`}
          style={{ top: `${(i * 37) % 90}%`, animationDelay: `${(i % 7) * 0.05}s`, ["--r" as string]: `${((i * 53) % 60) - 30}deg` }}
        />
      ))}
    </div>
  );
}
