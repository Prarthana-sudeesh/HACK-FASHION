import { describe, expect, it } from "vitest";
import { normaliseScan } from "@/lib/server/scan";
import { firstImage, rankWishlist, wishFit } from "@/lib/wishlist";
import { sampleCloset } from "@/data/sampleCloset";
import type { Garment } from "@/lib/types";

const raw = (over: Record<string, unknown> = {}) => ({
  name: "Rust cardigan",
  category: "top",
  colorHex: "#b7472a",
  pattern: "solid",
  styles: ["classic"],
  occasions: ["casual"],
  warmth: 3,
  box_2d: [50, 100, 950, 900],
  ...over,
});

const piece = (over: Partial<Garment> = {}): Garment => ({
  id: crypto.randomUUID(),
  name: "Rust cardigan",
  category: "top",
  colorHex: "#b7472a",
  colorName: "rust",
  pattern: "solid",
  styles: ["classic"],
  occasions: ["casual", "work"],
  warmth: 3,
  wears: 0,
  createdAt: "2026-12-23T00:00:00.000Z",
  image: "x",
  tagSource: "ai",
  ...over,
});

describe("shop screenshot prices", () => {
  it("keeps a sensible price, rounded to pence", () => {
    expect(normaliseScan({ items: [raw({ price: 39.999 })] })[0].price).toBe(40);
  });
  it("drops missing, zero or silly prices", () => {
    const [a, b, c] = normaliseScan({ items: [raw(), raw({ price: 0 }), raw({ price: 1e7 })] });
    expect([a.price, b.price, c.price]).toEqual([undefined, undefined, undefined]);
  });
});

describe("wishlist", () => {
  const closet = sampleCloset();

  it("counts the outfits a new piece makes", () => {
    expect(wishFit(piece(), closet).unlocked).toBeGreaterThan(0);
  });

  it("flags a near copy of something owned", () => {
    const owned = closet.find((g) => g.category === "outerwear")!;
    const copy = piece({ category: owned.category, colorHex: owned.colorHex, pattern: owned.pattern, styles: owned.styles, name: "Copy" });
    expect(wishFit(copy, closet).lookalike?.id).toBe(owned.id);
  });

  it("puts look-alikes last and busier pieces first", () => {
    const owned = closet.find((g) => g.category === "outerwear")!;
    const copy = piece({ id: "copy", category: owned.category, colorHex: owned.colorHex, pattern: owned.pattern, styles: owned.styles });
    const fresh = piece({ id: "fresh" });
    expect(rankWishlist([copy, fresh], closet).map((r) => r.item.id)).toEqual(["fresh", "copy"]);
  });

  it("finds the first usable image in a paste", () => {
    const txt = new File(["a"], "a.txt", { type: "text/plain" });
    const png = new File(["b"], "b.png", { type: "image/png" });
    expect(firstImage([txt, png])).toBe(png);
    expect(firstImage([txt])).toBeUndefined();
    expect(firstImage(null)).toBeUndefined();
  });
});
