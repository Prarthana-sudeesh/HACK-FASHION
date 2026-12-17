// "Should I buy this?": how a candidate garment fits the closet.
// Also outfit versatility per garment and cost-per-wear estimates.

import { colourDistance, nameColour } from "./colors";
import { enumerateOutfits } from "./stylist";
import type { Garment } from "./types";

export interface Duplicate {
  garment: Garment;
  similarity: number;
  reason: string;
}

export interface CompatibilityReport {
  /** 0..100 */
  score: number;
  verdict: "great buy" | "good addition" | "think twice" | "skip";
  outfitsUnlocked: number;
  outfitsBefore: number;
  /** Owned pieces it pairs with, most frequent partner first. */
  pairsWith: { garment: Garment; outfits: number }[];
  duplicates: Duplicate[];
  /** A sample of the new outfits, for display and try-on. */
  exampleOutfits: Garment[][];
  reasons: string[];
}

/** How similar two garments are as items (same role, colour, pattern, style). 0..1 */
export function garmentSimilarity(a: Garment, b: Garment): number {
  if (a.category !== b.category) return 0;
  const colour = Math.max(0, 1 - colourDistance(a.colorHex, b.colorHex) / 30);
  const pattern = a.pattern === b.pattern ? 1 : 0;
  const styleOverlap = a.styles.filter((s) => b.styles.includes(s)).length / Math.max(1, Math.min(a.styles.length, b.styles.length));
  return 0.55 * colour + 0.25 * pattern + 0.2 * styleOverlap;
}

export function findDuplicates(candidate: Garment, closet: Garment[], threshold = 0.75): Duplicate[] {
  return closet
    .filter((g) => g.id !== candidate.id)
    .map((g) => ({ garment: g, similarity: garmentSimilarity(candidate, g) }))
    .filter((d) => d.similarity >= threshold)
    .sort((a, b) => b.similarity - a.similarity)
    .map((d) => ({
      ...d,
      reason: `You already own a ${nameColour(d.garment.colorHex)} ${d.garment.pattern} ${d.garment.category}: ${d.garment.name}`,
    }));
}

export function compatibilityReport(candidate: Garment, closet: Garment[]): CompatibilityReport {
  const owned = closet.filter((g) => g.id !== candidate.id);
  const before = enumerateOutfits(owned).length;
  const withCandidate = enumerateOutfits([...owned, candidate], { mustInclude: candidate.id });
  const unlocked = withCandidate.length;

  const partnerCounts = new Map<string, number>();
  for (const outfit of withCandidate) {
    for (const g of outfit) if (g.id !== candidate.id) partnerCounts.set(g.id, (partnerCounts.get(g.id) ?? 0) + 1);
  }
  const byId = new Map(owned.map((g) => [g.id, g]));
  const pairsWith = [...partnerCounts.entries()]
    .map(([id, outfits]) => ({ garment: byId.get(id) as Garment, outfits }))
    .filter((p) => Boolean(p.garment))
    .sort((a, b) => b.outfits - a.outfits);

  const duplicates = findDuplicates(candidate, owned);

  // Score: outfits unlocked relative to how hard the same kind of piece already works
  // in this closet (matching the average scores 0.75), breadth of partners, duplicate penalty.
  const sameCategory = owned.filter((g) => g.category === candidate.category);
  const ownedVers = sameCategory.length ? versatility(owned) : null;
  const avgSame = ownedVers ? sameCategory.reduce((a, g) => a + (ownedVers.get(g.id) ?? 0), 0) / sameCategory.length : 0;
  const unlockPart = avgSame > 0 ? Math.min(1, (0.75 * unlocked) / avgSame) : Math.min(1, Math.log1p(unlocked) / Math.log1p(25));
  const partnerable = owned.filter((g) => g.category !== candidate.category && g.category !== "accessory").length || 1;
  const breadth = Math.min(1, pairsWith.length / partnerable);
  const dupPenalty = duplicates.length ? Math.min(0.45, duplicates[0].similarity * 0.5) : 0;
  const score = Math.round(Math.max(0, 100 * (0.65 * unlockPart + 0.35 * breadth - dupPenalty)));

  const verdict: CompatibilityReport["verdict"] = score >= 70 ? "great buy" : score >= 50 ? "good addition" : score >= 30 ? "think twice" : "skip";

  const reasons: string[] = [];
  if (avgSame > 0 && unlocked > 0) {
    reasons.push(
      unlocked >= avgSame
        ? `That's more than your average ${candidate.category} (${Math.round(avgSame)} outfits).`
        : `Your ${candidate.category}s average ${Math.round(avgSame)} outfits each, so this would work less hard than what you own.`,
    );
  }
  reasons.unshift(
    unlocked === 0
      ? "It doesn't make a complete, harmonious outfit with what you own yet."
      : `It creates ${unlocked} new outfit${unlocked === 1 ? "" : "s"} with pieces you own (you have ${before} today).`,
  );
  if (pairsWith.length) reasons.push(`Best partners: ${pairsWith.slice(0, 3).map((p) => p.garment.name).join(", ")}.`);
  if (duplicates.length) reasons.push(duplicates[0].reason + ".");
  if (candidate.category === "accessory") reasons.push("Accessories aren't counted in outfit totals; judge it on style.");

  return {
    score,
    verdict,
    outfitsUnlocked: unlocked,
    outfitsBefore: before,
    pairsWith,
    duplicates,
    exampleOutfits: withCandidate.slice(0, 6),
    reasons,
  };
}

/** Number of valid outfits each garment appears in. */
export function versatility(closet: Garment[]): Map<string, number> {
  const counts = new Map<string, number>(closet.map((g) => [g.id, 0]));
  for (const outfit of enumerateOutfits(closet)) for (const g of outfit) counts.set(g.id, (counts.get(g.id) ?? 0) + 1);
  return counts;
}

export function costPerWear(price: number | undefined, wears: number): number | null {
  if (price === undefined || price <= 0) return null;
  return price / Math.max(1, wears);
}

/**
 * Expected cost per wear for a purchase: price over the wears the user expects
 * across the period they expect to keep it.
 */
export function projectedCostPerWear(price: number, wearsPerMonth: number, months: number): number | null {
  const wears = wearsPerMonth * months;
  if (price <= 0 || wears <= 0) return null;
  return price / wears;
}
