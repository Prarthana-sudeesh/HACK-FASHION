// Renders one print from the library as an SVG fill. Colours come from the
// CSS variables --p-base, --p-a and --p-b, so every print follows the room theme.

import { useId, type ReactNode } from "react";
import type { PrintId } from "@/lib/prints";

const A = "var(--p-a)";
const B = "var(--p-b)";
const BASE = "var(--p-base)";

function tile(id: PrintId): { w: number; h: number; body: ReactNode } {
  switch (id) {
    case "polka":
      return { w: 28, h: 28, body: <><circle cx="7" cy="7" r="5" fill={A} /><circle cx="21" cy="21" r="5" fill={A} /></> };
    case "leopard": {
      const spots: [number, number, number, number][] = [[14, 14, 7, 5], [44, 10, 6, 5], [30, 36, 8, 6], [56, 44, 6, 5], [10, 50, 7, 5], [46, 66, 7, 5], [20, 74, 5, 4]];
      return {
        w: 70, h: 84,
        body: spots.map(([x, y, rx, ry], i) => (
          <g key={i} transform={`rotate(${i * 37} ${x} ${y})`}>
            <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={B} />
            <ellipse cx={x} cy={y} rx={rx + 2} ry={ry + 2} fill="none" stroke={A} strokeWidth="3.4" strokeDasharray="8 4" strokeLinecap="round" />
          </g>
        )),
      };
    }
    case "cheetah": {
      const dots: [number, number, number][] = [[6, 8, 3.5], [24, 4, 2.8], [38, 14, 3.4], [14, 24, 3], [30, 30, 3.8], [6, 38, 2.6], [40, 38, 2.4], [20, 42, 2.2]];
      return { w: 46, h: 46, body: dots.map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.8} fill={A} transform={`rotate(${i * 50} ${x} ${y})`} />) };
    }
    case "zebra":
      return {
        w: 80, h: 56,
        body: (
          <g fill="none" stroke={A} strokeLinecap="round">
            <path d="M-4 6 Q20 -2 40 8 T84 6" strokeWidth="6" />
            <path d="M-4 20 Q16 12 36 22 T84 18" strokeWidth="4" />
            <path d="M-4 34 Q24 26 44 36 T84 32" strokeWidth="7" />
            <path d="M-4 48 Q18 42 38 50 T84 46" strokeWidth="4.5" />
          </g>
        ),
      };
    case "snakeskin":
      return {
        w: 24, h: 16,
        body: (
          <g stroke={A} strokeWidth="1.6" fill={B}>
            <path d="M0 16 Q6 2 12 16 Z" />
            <path d="M12 16 Q18 2 24 16 Z" />
            <path d="M-6 8 Q0 -6 6 8 Z" />
            <path d="M6 8 Q12 -6 18 8 Z" />
            <path d="M18 8 Q24 -6 30 8 Z" />
          </g>
        ),
      };
    case "gingham":
      return { w: 24, h: 24, body: <><rect width="12" height="24" fill={A} opacity=".45" /><rect width="24" height="12" fill={A} opacity=".45" /></> };
    case "tartan":
      return {
        w: 56, h: 56,
        body: (
          <>
            <rect width="20" height="56" fill={A} opacity=".55" />
            <rect width="56" height="20" fill={A} opacity=".55" />
            <rect x="32" width="3" height="56" fill={B} opacity=".8" />
            <rect y="32" width="56" height="3" fill={B} opacity=".8" />
            <rect x="44" width="1.5" height="56" fill={A} opacity=".7" />
            <rect y="44" width="56" height="1.5" fill={A} opacity=".7" />
          </>
        ),
      };
    case "houndstooth":
      return {
        w: 16, h: 16,
        body: <path d="M0 0h8v8H0z M8 8l4-4h4l-8 8z M8 8v4l-4 4H0z M8 0h2l-2 2z M0 8h2l-2 2z" fill={A} />,
      };
    case "windowpane":
      return { w: 40, h: 40, body: <path d="M0 1H40M1 0V40" stroke={A} strokeWidth="2" /> };
    case "breton":
      return { w: 20, h: 22, body: <rect y="0" width="20" height="7" fill={A} /> };
    case "pinstripe":
      return { w: 14, h: 14, body: <rect x="6.5" width="1.2" height="14" fill={A} /> };
    case "herringbone":
      return {
        w: 20, h: 12,
        body: (
          <g stroke={A} strokeWidth="2.4">
            <path d="M0 0 L10 6 M0 6 L10 12 M0 -6 L10 0 M0 12 L10 18" />
            <path d="M20 0 L10 6 M20 6 L10 12 M20 -6 L10 0 M20 12 L10 18" opacity=".55" />
          </g>
        ),
      };
    case "chevron":
      return { w: 28, h: 14, body: <path d="M-2 13 L14 1 L30 13" fill="none" stroke={A} strokeWidth="4" strokeLinejoin="miter" /> };
    case "argyle":
      return {
        w: 40, h: 56,
        body: (
          <>
            <path d="M20 0 L40 28 L20 56 L0 28 Z" fill={A} opacity=".6" />
            <path d="M0 0 L40 56 M40 0 L0 56" stroke={B} strokeWidth="1.2" strokeDasharray="4 3" />
          </>
        ),
      };
    case "floral": {
      const flower = (x: number, y: number, r: number, fill: string) => (
        <g key={`${x}-${y}`}>
          {[0, 72, 144, 216, 288].map((a) => (
            <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * r} cy={y + Math.sin((a * Math.PI) / 180) * r} r={r * 0.75} fill={fill} />
          ))}
          <circle cx={x} cy={y} r={r * 0.55} fill={BASE} />
        </g>
      );
      return { w: 48, h: 48, body: <>{flower(12, 12, 5, A)}{flower(36, 34, 4, B)}<circle cx="38" cy="10" r="1.6" fill={A} /><circle cx="10" cy="38" r="1.6" fill={B} /></> };
    }
    case "denim":
      return {
        w: 8, h: 8,
        body: (
          <>
            <path d="M-2 2 L2 -2 M0 8 L8 0 M6 10 L10 6" stroke={A} strokeWidth="1.6" opacity=".7" />
            <circle cx="5" cy="5" r=".6" fill={B} opacity=".8" />
          </>
        ),
      };
  }
}

/** A rectangle filled with a print. Size it with CSS (it fills its box). */
export function Print({ id, scale = 1, className }: { id: PrintId; scale?: number; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const t = tile(id);
  return (
    <svg className={className} width="100%" height="100%" aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <defs>
        <pattern id={`p${uid}`} width={t.w} height={t.h} patternUnits="userSpaceOnUse" patternTransform={scale !== 1 ? `scale(${scale})` : undefined}>
          <rect width={t.w} height={t.h} fill={BASE} />
          {t.body}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#p${uid})`} />
    </svg>
  );
}
