// "Will this suit me?" and the capsule wardrobe: pure colour logic on top of a
// season, so it runs on the device and is testable.

import { colourDistance, isNeutral } from "@/lib/colors";
import type { Category, Garment } from "@/lib/types";
import type { Season, Shade } from "./seasons";

export type Verdict = "love" | "good" | "careful" | "away";

export interface ColourCheck {
  verdict: Verdict;
  title: string;
  advice: string;
  /** 0..100 */
  score: number;
  closest: Shade;
  /** The shade from your palette to look for instead (or to pair with). */
  swap: Shade;
  pairWith: Shade[];
}

const nearest = (hex: string, shades: Shade[]): { shade: Shade; d: number } =>
  shades.reduce((best, shade) => {
    const d = colourDistance(hex, shade.hex);
    return d < best.d ? { shade, d } : best;
  }, { shade: shades[0], d: Infinity });

export function checkColour(hex: string, season: Season): ColourCheck {
  const good = nearest(hex, [...season.best, ...season.neutrals]);
  const bad = nearest(hex, season.caution);
  const score = Math.round(Math.max(0, Math.min(100, 100 - (good.d - 6) * 2.2 - (bad.d < good.d ? 30 : 0))));
  const verdict: Verdict =
    bad.d < good.d && bad.d < 25 ? "away" : good.d <= 14 ? "love" : good.d <= 26 && score >= 45 ? "good" : "careful";
  const words: Record<Verdict, [string, string]> = {
    love: ["Made for you", `Very close to your ${good.shade.name}. Wear it right by your face.`],
    good: ["A good choice", `It sits near your ${good.shade.name}. It should work well, especially with your neutrals.`],
    careful: ["Think twice", `It drifts from your palette. If you love it, keep it away from your face, or look for ${good.shade.name}.`],
    away: ["Not near your face", `It is close to ${bad.shade.name}, which tends to compete with your colouring. Try ${good.shade.name} instead.`],
  };
  const pool = isNeutral(hex) ? season.best : season.neutrals;
  return { verdict, title: words[verdict][0], advice: words[verdict][1], score, closest: good.shade, swap: good.shade, pairWith: pool.slice(0, 3) };
}

export interface CapsulePiece {
  id: string;
  name: string;
  category: Category;
  shade: Shade;
}

/** Twelve pieces in the season's own colours. */
export function capsuleFor(season: Season): CapsulePiece[] {
  const n = (i: number) => season.neutrals[i % season.neutrals.length];
  const b = (i: number) => season.best[i % season.best.length];
  const spec: [string, Category, Shade][] = [
    ["Everyday tee", "top", n(0)], ["Shirt", "top", b(0)], ["Knit", "top", b(2)], ["Evening top", "top", b(4)],
    ["Trousers", "bottom", n(2)], ["Denim", "bottom", n(5)], ["Skirt", "bottom", n(3)],
    ["Dress", "dress", b(1)],
    ["Blazer", "outerwear", n(4)], ["Coat", "outerwear", n(1)],
    ["Shoes", "shoes", n(3)], ["Bag", "accessory", n(2)],
  ];
  return spec.map(([name, category, shade]) => ({ id: `${season.id}-${name}`, name, category, shade }));
}

export const ownedMatch = (piece: CapsulePiece, closet: Garment[]): Garment | undefined =>
  closet.find((g) => g.category === piece.category && colourDistance(g.colorHex, piece.shade.hex) < 22);

/** Distinct outfits from the owned pieces: (tops × bottoms + dresses), with or without a layer. */
export function outfitCount(pieces: CapsulePiece[]): number {
  const c = (k: Category) => pieces.filter((p) => p.category === k).length;
  return (c("top") * c("bottom") + c("dress")) * (c("outerwear") + 1);
}
