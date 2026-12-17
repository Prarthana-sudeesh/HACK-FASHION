// Deterministic stylist: enumerates outfits from the closet and scores them
// with explainable factors. This is the scoring core every module reuses.

import { outfitHarmony, paletteFit } from "./colors";
import type { Category, Garment, Occasion, Outfit, Palette, ScoreFactor, ScoredOutfit } from "./types";

export const SLOT_ORDER: Category[] = ["top", "bottom", "dress", "outerwear", "shoes", "accessory"];
/** Try-on layering order: base layers first, outerwear last. */
export const TRYON_ORDER: Category[] = ["dress", "bottom", "top", "outerwear"];

export function outfitIds(outfit: Outfit): string[] {
  return SLOT_ORDER.map((s) => outfit[s]).filter((id): id is string => Boolean(id));
}

export function garmentsOf(outfit: Outfit, closet: Garment[]): Garment[] {
  const byId = new Map(closet.map((g) => [g.id, g]));
  return outfitIds(outfit)
    .map((id) => byId.get(id))
    .filter((g): g is Garment => Boolean(g));
}

export function outfitKey(outfit: Outfit): string {
  return outfitIds(outfit).sort().join("+");
}

export function outfitFromGarments(garments: Garment[]): Outfit {
  const o: Outfit = {};
  for (const g of garments) if (!o[g.category]) o[g.category] = g.id;
  return o;
}

/** Garments a try-on can render, in layering order (Clothsy works per garment). */
export function tryOnSequence(garments: Garment[]): Garment[] {
  return TRYON_ORDER.flatMap((c) => garments.filter((g) => g.category === c));
}

const MIN_HARMONY = 0.55;

/** Occasions every piece in the outfit supports (shoes/outerwear are lenient). */
export function sharedOccasions(garments: Garment[]): Occasion[] {
  const core = garments.filter((g) => g.category !== "outerwear" && g.category !== "accessory");
  if (core.length === 0) return [];
  return core.reduce<Occasion[]>((acc, g) => acc.filter((o) => g.occasions.includes(o)), [...core[0].occasions]);
}

export interface ValidityResult {
  valid: boolean;
  reason: string;
}

export function checkOutfit(garments: Garment[], closetHasShoes: boolean): ValidityResult {
  const cats = garments.map((g) => g.category);
  const hasDress = cats.includes("dress");
  const hasSeparates = cats.includes("top") && cats.includes("bottom");
  if (!hasDress && !hasSeparates) return { valid: false, reason: "needs a dress, or a top and a bottom" };
  if (hasDress && (cats.includes("top") || cats.includes("bottom"))) return { valid: false, reason: "dress plus separates" };
  if (closetHasShoes && !cats.includes("shoes")) return { valid: false, reason: "needs shoes" };
  if (sharedOccasions(garments).length === 0) return { valid: false, reason: "pieces don't share an occasion" };
  const h = outfitHarmony(garments.map((g) => g.colorHex));
  if (h.score < MIN_HARMONY) return { valid: false, reason: h.reason };
  return { valid: true, reason: h.reason };
}

/**
 * Every valid outfit in the closet (base + shoes + optional outerwear).
 * Accessories are optional extras and are not enumerated.
 */
export function enumerateOutfits(closet: Garment[], opts: { mustInclude?: string; limit?: number } = {}): Garment[][] {
  const limit = opts.limit ?? 20000;
  const by = (c: Category) => closet.filter((g) => g.category === c);
  const tops = by("top");
  const bottoms = by("bottom");
  const dresses = by("dress");
  const shoes = by("shoes");
  const outer = by("outerwear");
  const hasShoes = shoes.length > 0;

  const bases: Garment[][] = [...dresses.map((d) => [d])];
  for (const t of tops) for (const b of bottoms) bases.push([t, b]);

  const out: Garment[][] = [];
  const shoeOpts: (Garment | null)[] = hasShoes ? shoes : [null];
  const outerOpts: (Garment | null)[] = [null, ...outer];
  for (const base of bases) {
    for (const s of shoeOpts) {
      for (const o of outerOpts) {
        const combo = [...base, ...(s ? [s] : []), ...(o ? [o] : [])];
        if (opts.mustInclude && !combo.some((g) => g.id === opts.mustInclude)) continue;
        if (checkOutfit(combo, hasShoes).valid) out.push(combo);
        if (out.length >= limit) return out;
      }
    }
  }
  return out;
}

// ---------- Scoring ----------

export interface PlanContext {
  occasion: Occasion;
  /** Temperature in °C. */
  tempC: number;
  palette?: Palette;
  now?: Date;
}

export function targetWarmth(tempC: number): number {
  if (tempC >= 24) return 1.5;
  if (tempC >= 18) return 2.5;
  if (tempC >= 12) return 3.3;
  if (tempC >= 5) return 4.2;
  return 5;
}

export function outfitWarmth(garments: Garment[]): number {
  const core = garments.filter((g) => g.category === "top" || g.category === "bottom" || g.category === "dress");
  const base = core.length ? core.reduce((a, g) => a + g.warmth, 0) / core.length : 2;
  const coat = garments.find((g) => g.category === "outerwear");
  return Math.min(5, base + (coat ? coat.warmth * 0.45 : 0));
}

const DAY = 86_400_000;

export function daysSinceWorn(g: Garment, now: Date): number | null {
  if (!g.lastWorn) return null;
  return Math.max(0, Math.floor((now.getTime() - new Date(g.lastWorn).getTime()) / DAY));
}

export function scoreOutfit(garments: Garment[], ctx: PlanContext): ScoredOutfit {
  const now = ctx.now ?? new Date();
  const factors: ScoreFactor[] = [];

  const core = garments.filter((g) => g.category !== "accessory");
  const fit = core.filter((g) => g.occasions.includes(ctx.occasion));
  factors.push({
    key: "occasion",
    label: "Occasion",
    score: core.length ? fit.length / core.length : 0,
    weight: 0.3,
    reason:
      fit.length === core.length
        ? `every piece works for ${ctx.occasion}`
        : `${core.length - fit.length} piece(s) aren't usually worn for ${ctx.occasion}`,
  });

  const target = targetWarmth(ctx.tempC);
  const warmth = outfitWarmth(garments);
  const diff = warmth - target;
  factors.push({
    key: "weather",
    label: "Weather",
    score: Math.max(0, 1 - Math.abs(diff) / 3),
    weight: 0.2,
    reason:
      Math.abs(diff) < 0.75
        ? `right warmth for ${ctx.tempC}°C`
        : diff < 0
          ? `may be chilly at ${ctx.tempC}°C`
          : `may be too warm at ${ctx.tempC}°C`,
  });

  const h = outfitHarmony(garments.map((g) => g.colorHex));
  factors.push({ key: "harmony", label: "Colour harmony", score: h.score, weight: 0.3, reason: h.reason });

  const days = garments.map((g) => daysSinceWorn(g, now));
  const freshScores = days.map((d) => (d === null ? 1 : Math.min(1, d / 14)));
  const fresh = freshScores.reduce((a, b) => a + b, 0) / Math.max(1, freshScores.length);
  const stale = garments.filter((_, i) => days[i] !== null && (days[i] ?? 0) < 3);
  const forgotten = garments.filter((_, i) => days[i] === null || (days[i] ?? 0) > 30);
  factors.push({
    key: "freshness",
    label: "Freshness",
    score: fresh,
    weight: 0.2,
    reason: stale.length
      ? `${stale[0].name} was worn in the last few days`
      : forgotten.length
        ? `brings back ${forgotten[0].name}`
        : "nothing worn too recently",
  });

  if (ctx.palette) {
    // Pieces near the face count double.
    const weighted = garments
      .filter((g) => g.category !== "shoes")
      .map((g) => ({ f: paletteFit(g.colorHex, ctx.palette as Palette), w: g.category === "top" || g.category === "dress" || g.category === "outerwear" ? 2 : 1 }));
    const wsum = weighted.reduce((a, x) => a + x.w, 0) || 1;
    const score = weighted.reduce((a, x) => a + x.f.score * x.w, 0) / wsum;
    const worst = [...weighted].sort((a, b) => a.f.score - b.f.score)[0];
    factors.push({
      key: "palette",
      label: "Your palette",
      score,
      weight: 0.2,
      reason: score >= 0.7 ? `colours sit well in ${ctx.palette.name}` : (worst?.f.reason ?? "outside your palette"),
    });
  }

  const wsum = factors.reduce((a, f) => a + f.weight, 0);
  const total = factors.reduce((a, f) => a + f.score * f.weight, 0) / wsum;
  const outfit: Outfit = outfitFromGarments(garments);
  return { outfit, total, factors };
}

/** Best `n` outfits for the context, avoiding repeats of the same top/dress. */
export function planOutfits(closet: Garment[], ctx: PlanContext, n = 3): ScoredOutfit[] {
  const scored = enumerateOutfits(closet)
    .map((g) => scoreOutfit(g, ctx))
    .sort((a, b) => b.total - a.total);
  const picked: ScoredOutfit[] = [];
  const usedHero = new Set<string>();
  for (const s of scored) {
    const hero = s.outfit.dress ?? s.outfit.top ?? "";
    if (usedHero.has(hero)) continue;
    usedHero.add(hero);
    picked.push(s);
    if (picked.length >= n) break;
  }
  return picked;
}
