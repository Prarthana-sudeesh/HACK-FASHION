// Occasion Switcher: restyle an outfit for another occasion by swapping
// the pieces that don't suit it, keeping the rest of the look.

import { outfitHarmony } from "./colors";
import { checkOutfit } from "./stylist";
import type { Garment, Occasion } from "./types";

export interface Swap {
  from: Garment;
  to: Garment;
  reason: string;
}

export interface SwitchResult {
  garments: Garment[];
  swaps: Swap[];
  kept: Garment[];
  ok: boolean;
  note: string;
}

export const OCCASION_TIPS: Record<Occasion, string> = {
  casual: "Relax it: swap structured pieces for soft ones and flat shoes.",
  university: "Comfortable and practical: layers, trainers or flats, a bag that fits a laptop.",
  work: "Polish it: one structured piece (blazer, tailored trousers) and clean shoes.",
  party: "Add one statement: shine, a bold colour or a heel.",
  formal: "Go tailored and tonal; keep accessories refined.",
  sport: "Technical fabrics and trainers.",
};

export function switchOccasion(outfit: Garment[], target: Occasion, closet: Garment[]): SwitchResult {
  const swaps: Swap[] = [];
  const kept: Garment[] = [];
  const result: Garment[] = [];
  const hasShoes = closet.some((g) => g.category === "shoes");

  for (const piece of outfit) {
    if (piece.occasions.includes(target) || piece.category === "accessory") {
      kept.push(piece);
      result.push(piece);
      continue;
    }
    const others = outfit.filter((g) => g.id !== piece.id);
    const candidates = closet
      .filter((g) => g.category === piece.category && g.id !== piece.id && g.occasions.includes(target))
      .map((g) => ({ g, h: outfitHarmony([...others, g].map((x) => x.colorHex)).score }))
      .sort((a, b) => b.h - a.h);
    const best = candidates[0];
    if (best) {
      swaps.push({ from: piece, to: best.g, reason: `${best.g.name} is ${target}-ready and keeps the colours working` });
      result.push(best.g);
    } else {
      kept.push(piece);
      result.push(piece);
    }
  }
  const check = checkOutfit(result, hasShoes);
  const stillOff = result.filter((g) => g.category !== "accessory" && g.category !== "outerwear" && !g.occasions.includes(target));
  const ok = check.valid && stillOff.length === 0;
  const note = ok
    ? swaps.length
      ? `Swapped ${swaps.length} piece(s) for ${target}. ${OCCASION_TIPS[target]}`
      : `This outfit already works for ${target}. ${OCCASION_TIPS[target]}`
    : stillOff.length
      ? `No ${target} option in your closet for: ${stillOff.map((g) => g.name).join(", ")}. ${OCCASION_TIPS[target]}`
      : `Closest version for ${target}: ${check.reason}.`;
  return { garments: result, swaps, kept, ok, note };
}
