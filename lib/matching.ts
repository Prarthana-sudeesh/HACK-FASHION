// Match inspiration pieces to the closet ("Recreate with my closet").

import { colourDistance, nameColour } from "./colors";
import type { Category, Garment, InspirationPiece } from "./types";

export interface PieceMatch {
  piece: InspirationPiece;
  best?: { garment: Garment; score: number; reasons: string[] };
  alternatives: { garment: Garment; score: number }[];
  /** True when the best match is good enough to use. */
  matched: boolean;
}

/** Categories that can stand in for each other at a lower score. */
const STAND_INS: Partial<Record<Category, Category[]>> = {
  top: ["outerwear"],
  outerwear: ["top"],
};

export const MATCH_THRESHOLD = 0.55;

export function scorePieceAgainst(piece: InspirationPiece, g: Garment): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let category = 0;
  if (g.category === piece.category) {
    category = 1;
    reasons.push(`same type (${g.category})`);
  } else if (STAND_INS[piece.category]?.includes(g.category)) {
    category = 0.5;
    reasons.push(`${g.category} can stand in for a ${piece.category}`);
  } else {
    return { score: 0, reasons: ["different garment type"] };
  }
  const d = colourDistance(piece.colorHex, g.colorHex);
  const colour = Math.max(0, 1 - d / 45);
  reasons.push(colour > 0.7 ? `close colour (${nameColour(g.colorHex)})` : colour > 0.35 ? `similar tone (${nameColour(g.colorHex)})` : `different colour (${nameColour(g.colorHex)})`);
  const pattern = piece.pattern === g.pattern ? 1 : piece.pattern === "solid" || g.pattern === "solid" ? 0.3 : 0.5;
  if (pattern === 1 && piece.pattern !== "solid") reasons.push(`same ${piece.pattern} pattern`);
  const style = piece.styles.length ? piece.styles.filter((s) => g.styles.includes(s)).length / piece.styles.length : 0.5;
  if (style > 0) reasons.push("matching style");
  const score = 0.45 * category + 0.35 * colour + 0.1 * pattern + 0.1 * style;
  return { score: Math.round(score * 100) / 100, reasons };
}

export function matchPieces(pieces: InspirationPiece[], closet: Garment[]): PieceMatch[] {
  const used = new Set<string>();
  return pieces.map((piece) => {
    const ranked = closet
      .map((g) => ({ garment: g, ...scorePieceAgainst(piece, g) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);
    // Prefer a garment not already used by an earlier piece.
    const pick = ranked.find((r) => !used.has(r.garment.id)) ?? ranked[0];
    const matched = Boolean(pick && pick.score >= MATCH_THRESHOLD);
    if (pick && matched) used.add(pick.garment.id);
    return {
      piece,
      best: pick ? { garment: pick.garment, score: pick.score, reasons: pick.reasons } : undefined,
      alternatives: ranked.filter((r) => r !== pick).slice(0, 3).map((r) => ({ garment: r.garment, score: r.score })),
      matched,
    };
  });
}

/** Overall recreation score, 0..100: how much of the look the closet covers. */
export function recreationScore(matches: PieceMatch[]): number {
  if (!matches.length) return 0;
  const sum = matches.reduce((a, m) => a + (m.matched && m.best ? m.best.score : 0), 0);
  return Math.round((sum / matches.length) * 100);
}

/** Pieces to buy (or thrift) to complete the look. */
export function shoppingList(matches: PieceMatch[]): InspirationPiece[] {
  return matches.filter((m) => !m.matched).map((m) => m.piece);
}
