import type { Palette } from "@/lib/types";

// Seasonal colour palettes (a common styling framework, not a science).
export const PALETTES: Palette[] = [
  {
    id: "spring",
    name: "Warm Spring",
    description: "Warm, light and clear: golden undertones, fresh brights.",
    colors: [
      { hex: "#f3e3a0", name: "butter yellow" }, { hex: "#f08070", name: "coral" }, { hex: "#e8772e", name: "apricot orange" },
      { hex: "#9fd3a8", name: "spring green" }, { hex: "#5cc4c4", name: "aqua" }, { hex: "#efe3c8", name: "cream" },
      { hex: "#c19a6b", name: "camel" }, { hex: "#4a6b8f", name: "warm denim" }, { hex: "#f2c4a8", name: "peach" },
      { hex: "#b5895a", name: "golden tan" },
    ],
    avoid: [{ hex: "#111111", name: "black" }, { hex: "#5a2a4a", name: "plum" }],
  },
  {
    id: "summer",
    name: "Cool Summer",
    description: "Cool, light and soft: rosy undertones, muted pastels.",
    colors: [
      { hex: "#c8b6e2", name: "lavender" }, { hex: "#a9c7e3", name: "powder blue" }, { hex: "#f2c4c8", name: "blush" },
      { hex: "#8a9bb5", name: "dusty blue" }, { hex: "#9caf88", name: "soft sage" }, { hex: "#c8c8c8", name: "dove grey" },
      { hex: "#36454f", name: "slate" }, { hex: "#b05a7a", name: "raspberry" }, { hex: "#f8f8f6", name: "soft white" },
      { hex: "#1f2a44", name: "soft navy" },
    ],
    avoid: [{ hex: "#e8772e", name: "orange" }, { hex: "#d4a017", name: "mustard" }],
  },
  {
    id: "autumn",
    name: "Warm Autumn",
    description: "Warm, deep and muted: earthy, golden, rich.",
    colors: [
      { hex: "#b5532a", name: "rust" }, { hex: "#c46a4a", name: "terracotta" }, { hex: "#d4a017", name: "mustard" },
      { hex: "#6b6b2f", name: "olive" }, { hex: "#2e5a3a", name: "forest green" }, { hex: "#6f4a2f", name: "chocolate brown" },
      { hex: "#c19a6b", name: "camel" }, { hex: "#efe3c8", name: "cream" }, { hex: "#1f7a7a", name: "teal" },
      { hex: "#6d1a2a", name: "burgundy" },
    ],
    avoid: [{ hex: "#e88ab0", name: "bubblegum pink" }, { hex: "#a9c7e3", name: "icy blue" }],
  },
  {
    id: "winter",
    name: "Cool Winter",
    description: "Cool, deep and clear: high contrast, jewel tones.",
    colors: [
      { hex: "#111111", name: "black" }, { hex: "#f8f8f6", name: "pure white" }, { hex: "#c8102e", name: "true red" },
      { hex: "#1f4fbf", name: "cobalt" }, { hex: "#1a8a5a", name: "emerald" }, { hex: "#c2187a", name: "fuchsia" },
      { hex: "#1f2a44", name: "navy" }, { hex: "#6a3d9a", name: "royal purple" }, { hex: "#c0c0c8", name: "silver" },
      { hex: "#6d1a2a", name: "deep wine" },
    ],
    avoid: [{ hex: "#c19a6b", name: "camel" }, { hex: "#e8772e", name: "orange" }],
  },
];

export const paletteById = (id?: string): Palette | undefined => PALETTES.find((p) => p.id === id);
