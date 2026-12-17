import type { Garment } from "@/lib/types";

let n = 0;
export function g(partial: Partial<Garment> & Pick<Garment, "category" | "colorHex">): Garment {
  n++;
  return {
    id: partial.id ?? `g${n}`,
    name: partial.name ?? `${partial.category} ${n}`,
    colorName: "x",
    pattern: "solid",
    styles: ["classic"],
    occasions: ["casual", "work"],
    warmth: 2,
    wears: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    image: "",
    tagSource: "manual",
    ...partial,
  };
}

/** A small closet: 2 tops, 2 bottoms, 1 pair of shoes. */
export function miniCloset(): Garment[] {
  return [
    g({ id: "t-white", category: "top", colorHex: "#f8f8f6" }),
    g({ id: "t-navy", category: "top", colorHex: "#1f2a44" }),
    g({ id: "b-jeans", category: "bottom", colorHex: "#4a6b8f" }),
    g({ id: "b-black", category: "bottom", colorHex: "#1f1f1f" }),
    g({ id: "s-white", category: "shoes", colorHex: "#f5f5f5" }),
  ];
}
