import { describe, expect, it } from "vitest";
import { normaliseScan } from "@/lib/server/scan";
import { alreadyOwned, mergeRepeats } from "@/lib/scan";
import type { Garment } from "@/lib/types";

const item = (over: Record<string, unknown> = {}) => ({
  name: "Camel wool coat",
  category: "outerwear",
  colorHex: "#c19a6b",
  pattern: "solid",
  styles: ["classic", "classic"],
  occasions: ["work"],
  warmth: 4.6,
  box_2d: [100, 200, 900, 800],
  ...over,
});

describe("normaliseScan", () => {
  it("turns 0-1000 boxes into fractions and tidies the tags", () => {
    const [a] = normaliseScan({ items: [item()] });
    expect(a.box).toEqual([0.1, 0.2, 0.9, 0.8]);
    expect(a.warmth).toBe(5);
    expect(a.styles).toEqual(["classic"]);
    expect(a.colorName).toBeTruthy();
  });

  it("drops empty or inside-out boxes", () => {
    expect(normaliseScan({ items: [item({ box_2d: [500, 500, 505, 900] }), item({ box_2d: [900, 100, 100, 900] })] })).toEqual([]);
  });
});

describe("scan review helpers", () => {
  const coat = { category: "outerwear", colorHex: "#c19a6b", pattern: "solid" } as const;

  it("merges the same piece seen in two photos", () => {
    const merged = mergeRepeats([coat, { ...coat, colorHex: "#c49d6e" }, { ...coat, category: "top" as const }]);
    expect(merged.map((m) => m.seen)).toEqual([2, 1]);
  });

  it("spots a piece already in the closet, ignoring samples", () => {
    const owned = { ...coat, id: "1", name: "My camel coat" } as unknown as Garment;
    expect(alreadyOwned(coat, [owned])?.name).toBe("My camel coat");
    expect(alreadyOwned(coat, [{ ...owned, sample: true }])).toBeUndefined();
    expect(alreadyOwned({ ...coat, colorHex: "#1f2a44" }, [owned])).toBeUndefined();
  });
});
