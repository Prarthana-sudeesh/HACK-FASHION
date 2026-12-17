import { describe, expect, it } from "vitest";
import { SAMPLE_BREAKDOWNS, sampleCloset } from "@/data/sampleCloset";
import { MATCH_THRESHOLD, matchPieces, recreationScore, scorePieceAgainst, shoppingList } from "@/lib/matching";
import type { InspirationPiece } from "@/lib/types";
import { g, miniCloset } from "./helpers";

const piece = (p: Partial<InspirationPiece> & Pick<InspirationPiece, "category" | "colorHex">): InspirationPiece => ({
  description: "piece",
  colorName: "x",
  pattern: "solid",
  silhouette: "regular",
  styles: ["classic"],
  ...p,
});

describe("closet matching for inspiration recreation", () => {
  it("prefers the same category and the closest colour", () => {
    const [m] = matchPieces([piece({ category: "top", colorHex: "#1c2740" })], miniCloset());
    expect(m.best?.garment.id).toBe("t-navy");
    expect(m.matched).toBe(true);
  });

  it("never matches across unrelated categories", () => {
    expect(scorePieceAgainst(piece({ category: "shoes", colorHex: "#f8f8f6" }), g({ category: "top", colorHex: "#f8f8f6" })).score).toBe(0);
  });

  it("lets outerwear stand in for a top at a lower score", () => {
    const top = scorePieceAgainst(piece({ category: "top", colorHex: "#222222" }), g({ category: "top", colorHex: "#222222" }));
    const coat = scorePieceAgainst(piece({ category: "top", colorHex: "#222222" }), g({ category: "outerwear", colorHex: "#222222" }));
    expect(coat.score).toBeGreaterThan(0);
    expect(coat.score).toBeLessThan(top.score);
  });

  it("does not reuse one garment for two pieces when another fits", () => {
    const ms = matchPieces([piece({ category: "top", colorHex: "#f8f8f6" }), piece({ category: "top", colorHex: "#f0f0ee" })], miniCloset());
    expect(ms[0].best?.garment.id).not.toBe(ms[1].best?.garment.id);
  });

  it("puts unmatched pieces on the shopping list", () => {
    const ms = matchPieces([piece({ category: "top", colorHex: "#f8f8f6" }), piece({ category: "dress", colorHex: "#c8102e" })], miniCloset());
    expect(shoppingList(ms).map((p) => p.category)).toEqual(["dress"]);
    expect(recreationScore(ms)).toBeGreaterThan(0);
    expect(recreationScore(ms)).toBeLessThan(100);
  });

  it("recreates most of the autumn sample board from the sample closet", () => {
    const ms = matchPieces(SAMPLE_BREAKDOWNS["inspo-autumn-layers"].pieces, sampleCloset());
    const ids = ms.map((m) => (m.matched ? m.best?.garment.id : null));
    expect(ids).toContain("sample-camel-coat");
    expect(ids).toContain("sample-cream-knit");
    expect(ids).toContain("sample-blue-jeans");
    expect(ms.every((m) => !m.matched || (m.best?.score ?? 0) >= MATCH_THRESHOLD)).toBe(true);
  });
});
