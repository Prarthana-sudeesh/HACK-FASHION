import { describe, expect, it } from "vitest";
import { sampleCloset } from "@/data/sampleCloset";
import { compatibilityReport, costPerWear, findDuplicates, projectedCostPerWear, versatility } from "@/lib/compatibility";
import { enumerateOutfits } from "@/lib/stylist";
import { g, miniCloset } from "./helpers";

describe("enumerateOutfits / versatility", () => {
  it("counts every top×bottom×shoes combination that is valid", () => {
    // 2 tops × 2 bottoms × 1 shoes, all neutrals sharing occasions → 4 outfits
    expect(enumerateOutfits(miniCloset())).toHaveLength(4);
  });

  it("gives each garment the number of outfits it appears in", () => {
    const v = versatility(miniCloset());
    expect(v.get("t-white")).toBe(2);
    expect(v.get("b-jeans")).toBe(2);
    expect(v.get("s-white")).toBe(4);
  });

  it("excludes pieces that share no occasion", () => {
    const closet = [...miniCloset(), g({ id: "t-party", category: "top", colorHex: "#111111", occasions: ["party"] })];
    expect(versatility(closet).get("t-party")).toBe(0);
  });

  it("requires shoes when the closet has shoes, and a base", () => {
    const closet = miniCloset().filter((x) => x.category !== "top");
    expect(enumerateOutfits(closet)).toHaveLength(0);
  });

  it("treats a dress as a complete base", () => {
    const closet = [g({ id: "d", category: "dress", colorHex: "#151515" }), g({ id: "s", category: "shoes", colorHex: "#141414" })];
    expect(enumerateOutfits(closet)).toHaveLength(1);
  });
});

describe("compatibilityReport", () => {
  it("counts the outfits a new piece unlocks and its partners", () => {
    const candidate = g({ id: "cand", category: "top", colorHex: "#efe3c8" });
    const r = compatibilityReport(candidate, miniCloset());
    expect(r.outfitsBefore).toBe(4);
    expect(r.outfitsUnlocked).toBe(2); // with each of the 2 bottoms
    expect(r.pairsWith.map((p) => p.garment.id)).toEqual(expect.arrayContaining(["b-jeans", "b-black", "s-white"]));
    expect(r.pairsWith[0].garment.id).toBe("s-white"); // in every new outfit
    expect(r.score).toBeGreaterThan(0);
  });

  it("flags a near-duplicate and lowers the score", () => {
    const closet = miniCloset();
    const dup = g({ id: "dup", category: "top", colorHex: "#f9f9f7" });
    const fresh = g({ id: "fresh", category: "top", colorHex: "#c19a6b" });
    const a = compatibilityReport(dup, closet);
    const b = compatibilityReport(fresh, closet);
    expect(a.duplicates[0]?.garment.id).toBe("t-white");
    expect(b.duplicates).toHaveLength(0);
    expect(a.score).toBeLessThan(b.score);
  });

  it("scores zero outfits for a piece nothing pairs with", () => {
    const odd = g({ id: "odd", category: "top", colorHex: "#c2187a", occasions: ["sport"] });
    const r = compatibilityReport(odd, miniCloset());
    expect(r.outfitsUnlocked).toBe(0);
    expect(r.verdict).toBe("skip");
  });

  it("finds the sample white trainers as a duplicate of the sample closet's", () => {
    const closet = sampleCloset(new Date("2026-12-01"));
    const cand = g({ id: "c", category: "shoes", colorHex: "#f7f7f7", styles: ["minimalist", "streetwear", "sporty"] });
    expect(findDuplicates(cand, closet)[0]?.garment.id).toBe("sample-white-trainers");
  });
});

describe("cost per wear", () => {
  it("divides price by wears, with at least one wear", () => {
    expect(costPerWear(60, 30)).toBe(2);
    expect(costPerWear(60, 0)).toBe(60);
    expect(costPerWear(undefined, 3)).toBeNull();
  });
  it("projects cost per wear from expected wears", () => {
    expect(projectedCostPerWear(48, 4, 12)).toBe(1);
    expect(projectedCostPerWear(48, 0, 12)).toBeNull();
  });
});
