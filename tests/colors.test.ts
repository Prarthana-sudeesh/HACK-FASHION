import { describe, expect, it } from "vitest";
import { PALETTES, paletteById } from "@/data/palettes";
import {
  closetColourCompatibility,
  closetColourMap,
  colourAlternatives,
  colourDistance,
  colourFamily,
  dominantColour,
  harmony,
  isNeutral,
  lightingCheck,
  nameColour,
  outfitHarmony,
  paletteFit,
} from "@/lib/colors";
import { scoreOutfit } from "@/lib/stylist";
import type { Palette } from "@/lib/types";
import { g, miniCloset } from "./helpers";

const autumn = paletteById("autumn") as Palette;
const winter = paletteById("winter") as Palette;

describe("colour basics", () => {
  it("names and classifies colours", () => {
    expect(nameColour("#c19a6b")).toBe("camel");
    expect(isNeutral("#1f2a44")).toBe(true); // navy
    expect(isNeutral("#c8102e")).toBe(false);
    expect(colourFamily("#2e5a3a")).toBe("green");
    expect(colourDistance("#ffffff", "#ffffff")).toBe(0);
  });

  it("finds the dominant colour while ignoring a white background", () => {
    const px: number[] = [];
    for (let i = 0; i < 50; i++) px.push(255, 255, 255, 255);
    for (let i = 0; i < 20; i++) px.push(181, 83, 42, 255);
    expect(nameColour(dominantColour(px))).toBe("rust");
  });

  it("flags dark photos in the lighting check", () => {
    expect(lightingCheck([20, 20, 20, 255, 30, 30, 30, 255]).verdict).toBe("too-dark");
    expect(lightingCheck([150, 140, 130, 255]).verdict).toBe("ok");
  });
});

describe("harmony", () => {
  it("rates neutrals as easy pairings", () => {
    expect(harmony("#f8f8f6", "#c8102e").score).toBeGreaterThanOrEqual(0.85);
  });
  it("rates clashing brights lower than analogous colours", () => {
    expect(harmony("#c8102e", "#1a8a5a").score).toBeGreaterThan(0.6); // complementary
    expect(harmony("#e8772e", "#6a3d9a").score).toBeLessThan(harmony("#e8772e", "#d4a017").score);
  });
  it("penalises outfits with many loud colour families", () => {
    expect(outfitHarmony(["#c8102e", "#1a8a5a", "#1f4fbf", "#d4a017"]).score).toBeLessThan(outfitHarmony(["#f8f8f6", "#1f2a44", "#c8102e"]).score);
  });
});

describe("palette compatibility", () => {
  it("scores palette colours high and avoided colours low", () => {
    expect(paletteFit("#b5532a", autumn).score).toBeGreaterThan(0.85);
    expect(paletteFit("#e88ab0", autumn).avoided).toBe(true);
    expect(paletteFit("#e88ab0", autumn).score).toBeLessThanOrEqual(0.25);
  });

  it("is forgiving with neutrals", () => {
    expect(paletteFit("#8a8a8a", autumn).score).toBeGreaterThanOrEqual(0.6);
  });

  it("suggests alternatives from the palette that keep the hue", () => {
    const alts = colourAlternatives("#e8772e", autumn); // orange → rust / terracotta
    expect(alts).toHaveLength(3);
    expect(alts.map((a) => a.name)).toContain("rust");
    for (const a of alts) expect(autumn.colors.map((c) => c.hex)).toContain(a.hex);
  });

  it("adds an optional palette factor to outfit scoring", () => {
    const outfit = miniCloset().filter((x) => ["t-navy", "b-black", "s-white"].includes(x.id));
    const without = scoreOutfit(outfit, { occasion: "work", tempC: 15 });
    const withPalette = scoreOutfit(outfit, { occasion: "work", tempC: 15, palette: winter });
    expect(without.factors.some((f) => f.key === "palette")).toBe(false);
    expect(withPalette.factors.find((f) => f.key === "palette")?.score).toBeGreaterThan(0.7);
  });

  it("every palette has ten colours and valid hex codes", () => {
    for (const p of PALETTES) {
      expect(p.colors).toHaveLength(10);
      for (const c of [...p.colors, ...p.avoid]) expect(c.hex).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

describe("closet-level colour", () => {
  it("scores a garment against other categories only", () => {
    const closet = miniCloset();
    const c = closetColourCompatibility(closet[0], closet);
    expect(c.total).toBe(3); // 2 bottoms + shoes
    expect(c.score).toBeGreaterThan(0.7);
  });

  it("maps dominant families and palette gaps", () => {
    const closet = [g({ category: "top", colorHex: "#b5532a" }), g({ category: "bottom", colorHex: "#111111" })];
    const map = closetColourMap(closet, autumn);
    expect(map.families.map((f) => f.family)).toEqual(expect.arrayContaining(["neutral"]));
    expect(map.missingFamilies).toContain("blue");
    expect(map.paletteGaps.map((c) => c.name)).not.toContain("rust");
    expect(map.paletteGaps.map((c) => c.name)).toContain("olive");
  });
});
