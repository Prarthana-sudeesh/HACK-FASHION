import { nameColour } from "@/lib/colors";
import type { Aesthetic, Category, Garment, InspirationBreakdown, Occasion, Pattern, Warmth } from "@/lib/types";

// Sample closet drawn by scripts/draw_samples.py. Wear history is relative to
// the day the sample is loaded, so Insights always has something to show.
type Seed = [id: string, name: string, category: Category, hex: string, pattern: Pattern, styles: Aesthetic[], occasions: Occasion[], warmth: Warmth, price: number, wears: number, daysAgo: number | null];

const SEEDS: Seed[] = [
  ["white-tee", "White crew tee", "top", "#f8f8f6", "solid", ["minimalist", "classic"], ["casual", "university"], 1, 12, 41, 2],
  ["breton-top", "Breton stripe top", "top", "#f4f1e8", "striped", ["classic", "preppy"], ["casual", "university", "work"], 2, 30, 18, 9],
  ["cream-knit", "Cream cable knit", "top", "#efe3c8", "textured", ["old-money", "classic"], ["casual", "university", "work"], 4, 55, 22, 5],
  ["black-top", "Black V-neck top", "top", "#1b1b1b", "solid", ["minimalist", "edgy"], ["casual", "work", "party", "university"], 2, 20, 15, 12],
  ["sage-blouse", "Sage silk blouse", "top", "#9caf88", "solid", ["romantic", "classic"], ["work", "party", "formal"], 2, 48, 2, 75],
  ["pink-party-top", "Pink satin top", "top", "#e88ab0", "solid", ["y2k", "romantic"], ["party"], 1, 35, 1, null],
  ["blue-jeans", "Straight blue jeans", "bottom", "#4a6b8f", "solid", ["classic", "streetwear"], ["casual", "university", "party"], 3, 60, 52, 1],
  ["black-trousers", "Black tailored trousers", "bottom", "#1f1f1f", "solid", ["minimalist", "classic"], ["work", "formal", "party", "university"], 3, 45, 20, 6],
  ["beige-chinos", "Beige chinos", "bottom", "#d8c3a0", "solid", ["preppy", "old-money"], ["casual", "work", "university"], 3, 40, 6, 40],
  ["black-midi-skirt", "Black midi skirt", "bottom", "#1b1b1b", "solid", ["minimalist", "romantic"], ["work", "party", "formal"], 2, 38, 4, 33],
  ["black-slip-dress", "Black slip dress", "dress", "#151515", "solid", ["minimalist", "romantic"], ["party", "formal"], 1, 70, 3, 58],
  ["floral-midi-dress", "Navy floral midi dress", "dress", "#1f2a44", "floral", ["romantic", "boho"], ["casual", "party", "university"], 2, 50, 5, 20],
  ["camel-coat", "Camel wool coat", "outerwear", "#c19a6b", "solid", ["old-money", "classic"], ["casual", "work", "university", "formal", "party"], 5, 180, 30, 3],
  ["denim-jacket", "Denim jacket", "outerwear", "#5a7ca3", "solid", ["streetwear", "classic"], ["casual", "university"], 3, 55, 12, 25],
  ["black-blazer", "Black blazer", "outerwear", "#222222", "solid", ["classic", "minimalist"], ["work", "formal", "party", "university"], 3, 90, 9, 14],
  ["white-trainers", "White leather trainers", "shoes", "#f5f5f5", "solid", ["minimalist", "streetwear", "sporty"], ["casual", "university", "sport"], 2, 75, 80, 1],
  ["black-boots", "Black ankle boots", "shoes", "#1b1b1b", "solid", ["edgy", "classic"], ["casual", "work", "university", "party"], 3, 95, 35, 4],
  ["brown-loafers", "Brown loafers", "shoes", "#6f4a2f", "solid", ["old-money", "preppy"], ["work", "university", "casual", "formal"], 2, 85, 14, 10],
  ["black-heels", "Black heels", "shoes", "#141414", "solid", ["classic", "romantic"], ["party", "formal", "work"], 1, 65, 3, 90],
  ["tan-tote", "Tan leather tote", "accessory", "#b5895a", "solid", ["classic", "old-money"], ["work", "university", "casual"], 1, 120, 60, 2],
];

const DAY = 86_400_000;

export function sampleCloset(now = new Date()): Garment[] {
  return SEEDS.map(([id, name, category, hex, pattern, styles, occasions, warmth, price, wears, daysAgo]) => ({
    id: `sample-${id}`,
    name,
    category,
    colorHex: hex,
    colorName: nameColour(hex),
    pattern,
    styles,
    occasions,
    warmth,
    price,
    wears,
    lastWorn: daysAgo === null ? undefined : new Date(now.getTime() - daysAgo * DAY).toISOString(),
    createdAt: new Date(now.getTime() - 200 * DAY).toISOString(),
    image: `/samples/${id}.png`,
    tagSource: "manual",
    sample: true,
  }));
}

/** "Should I buy this?" sample products (drawn, so they can be try-on garments in mock mode). */
export const SAMPLE_PRODUCTS = [
  { id: "shop-rust-cardigan", label: "Rust cardigan", image: "/samples/shop-rust-cardigan.png", price: 39 },
  { id: "shop-leopard-skirt", label: "Leopard midi skirt", image: "/samples/shop-leopard-skirt.png", price: 45 },
  { id: "shop-white-trainers", label: "White trainers", image: "/samples/shop-white-trainers.png", price: 70 },
  { id: "shop-burgundy-coat", label: "Burgundy coat", image: "/samples/shop-burgundy-coat.png", price: 120 },
];

/** Inspiration boards: flat-lays with no people. */
export const SAMPLE_INSPIRATION = [
  { id: "inspo-autumn-layers", label: "Autumn layers", image: "/samples/inspo-autumn-layers.png" },
  { id: "inspo-street-tailoring", label: "Street tailoring", image: "/samples/inspo-street-tailoring.png" },
];

/** Hand-written breakdowns for the sample boards, used when no AI key is set. */
export const SAMPLE_BREAKDOWNS: Record<string, InspirationBreakdown> = {
  "inspo-autumn-layers": {
    aesthetic: "old-money",
    aestheticNotes: "Warm neutrals and texture: a camel coat over a cream knit, grounded by denim and dark boots, with a wine bag as the one accent.",
    pieces: [
      { category: "outerwear", description: "camel longline wool coat", colorHex: "#c19a6b", colorName: "camel", pattern: "solid", silhouette: "longline, relaxed", styles: ["old-money", "classic"] },
      { category: "top", description: "cream cable-knit jumper", colorHex: "#efe3c8", colorName: "cream", pattern: "textured", silhouette: "relaxed crew neck", styles: ["old-money", "classic"] },
      { category: "bottom", description: "mid-blue straight jeans", colorHex: "#4a6b8f", colorName: "denim blue", pattern: "solid", silhouette: "straight leg", styles: ["classic"] },
      { category: "shoes", description: "dark brown ankle boots", colorHex: "#3f2a1d", colorName: "chocolate", pattern: "solid", silhouette: "flat ankle boot", styles: ["classic", "western"] },
    ],
    accessories: ["burgundy top-handle bag"],
    palette: [
      { hex: "#c19a6b", name: "camel" },
      { hex: "#efe3c8", name: "cream" },
      { hex: "#4a6b8f", name: "denim blue" },
      { hex: "#6d1a2a", name: "burgundy" },
    ],
    source: "mock",
  },
  "inspo-street-tailoring": {
    aesthetic: "streetwear",
    aestheticNotes: "Sharp tailoring made casual: a black blazer with a plain white tee, wide charcoal trousers and clean white trainers.",
    pieces: [
      { category: "outerwear", description: "black single-breasted blazer", colorHex: "#222222", colorName: "black", pattern: "solid", silhouette: "boxy, slightly oversized", styles: ["minimalist", "streetwear"] },
      { category: "top", description: "white crew-neck tee", colorHex: "#f8f8f6", colorName: "white", pattern: "solid", silhouette: "regular fit", styles: ["minimalist"] },
      { category: "bottom", description: "charcoal wide-leg trousers", colorHex: "#36454f", colorName: "charcoal", pattern: "solid", silhouette: "wide leg, high waist", styles: ["streetwear", "minimalist"] },
      { category: "shoes", description: "white leather trainers", colorHex: "#f5f5f5", colorName: "white", pattern: "solid", silhouette: "low-top", styles: ["streetwear", "sporty"] },
    ],
    accessories: [],
    palette: [
      { hex: "#222222", name: "black" },
      { hex: "#f8f8f6", name: "white" },
      { hex: "#36454f", name: "charcoal" },
    ],
    source: "mock",
  },
};

/** Tags for sample products when no AI key is set. */
export const SAMPLE_PRODUCT_TAGS: Record<string, Omit<Garment, "id" | "image" | "createdAt" | "wears" | "tagSource">> = {
  "shop-rust-cardigan": { name: "Rust knit cardigan", category: "outerwear", colorHex: "#b5532a", colorName: "rust", pattern: "textured", styles: ["boho", "classic"], occasions: ["casual", "university", "work"], warmth: 3, price: 39 },
  "shop-leopard-skirt": { name: "Leopard midi skirt", category: "bottom", colorHex: "#c79a5b", colorName: "camel", pattern: "animal", styles: ["edgy", "classic"], occasions: ["casual", "party", "work", "university"], warmth: 2, price: 45 },
  "shop-white-trainers": { name: "White leather trainers", category: "shoes", colorHex: "#f7f7f7", colorName: "white", pattern: "solid", styles: ["minimalist", "streetwear", "sporty"], occasions: ["casual", "university", "sport"], warmth: 2, price: 70 },
  "shop-burgundy-coat": { name: "Burgundy wool coat", category: "outerwear", colorHex: "#6d1a2a", colorName: "burgundy", pattern: "solid", styles: ["classic", "old-money"], occasions: ["casual", "work", "university", "formal", "party"], warmth: 5, price: 120 },
};
