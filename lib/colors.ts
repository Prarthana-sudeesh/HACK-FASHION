// Colour maths: naming, harmony, palette fit, closet colour map.
// Pure functions so they run in the browser, on the server and in tests.

import type { Garment, Palette } from "./types";

export interface RGB {
  r: number;
  g: number;
  b: number;
}
export interface HSL {
  h: number; // 0..360
  s: number; // 0..1
  l: number; // 0..1
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export function normaliseHex(hex: string): string {
  let h = hex.trim().replace(/^#/, "").toLowerCase();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/.test(h)) return "#808080";
  return `#${h}`;
}

export function hexToRgb(hex: string): RGB {
  const h = normaliseHex(hex).slice(1);
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const to = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s, l };
}

export const hexToHsl = (hex: string): HSL => rgbToHsl(hexToRgb(hex));

/** sRGB → CIE Lab (D65). */
export function hexToLab(hex: string): [number, number, number] {
  const { r, g, b } = hexToRgb(hex);
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const R = lin(r);
  const G = lin(g);
  const B = lin(b);
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** Perceptual distance (CIE76 ΔE). ~2 = barely visible, >40 = very different. */
export function colourDistance(a: string, b: string): number {
  const [l1, a1, b1] = hexToLab(a);
  const [l2, a2, b2] = hexToLab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

const NAMED: [string, string][] = [
  ["black", "#111111"], ["charcoal", "#36454f"], ["grey", "#8a8a8a"], ["light grey", "#c8c8c8"],
  ["white", "#f8f8f6"], ["ivory", "#f3ecd9"], ["cream", "#efe3c8"], ["beige", "#d8c3a0"],
  ["camel", "#c19a6b"], ["tan", "#b5895a"], ["brown", "#6f4a2f"], ["chocolate", "#3f2a1d"],
  ["mocha", "#8b6a55"], ["navy", "#1f2a44"], ["denim blue", "#4a6b8f"], ["light blue", "#a9c7e3"],
  ["cobalt", "#1f4fbf"], ["teal", "#1f7a7a"], ["sage", "#9caf88"], ["olive", "#6b6b2f"],
  ["forest green", "#2e5a3a"], ["emerald", "#1a8a5a"], ["mint", "#bfe6d0"], ["butter yellow", "#f3e3a0"],
  ["mustard", "#d4a017"], ["orange", "#e8772e"], ["rust", "#b5532a"], ["terracotta", "#c46a4a"],
  ["coral", "#f08070"], ["red", "#c8102e"], ["burgundy", "#6d1a2a"], ["blush pink", "#f2c4c8"],
  ["pink", "#e88ab0"], ["fuchsia", "#c2187a"], ["lilac", "#c8b6e2"], ["purple", "#6a3d9a"],
  ["plum", "#5a2a4a"], ["khaki", "#b9a66b"], ["silver", "#c0c0c8"], ["gold", "#c9a43a"],
];

export function nameColour(hex: string): string {
  let best = NAMED[0];
  let bestD = Infinity;
  for (const entry of NAMED) {
    const d = colourDistance(hex, entry[1]);
    if (d < bestD) {
      bestD = d;
      best = entry;
    }
  }
  return best[0];
}

export type ColourFamily = "neutral" | "brown" | "red" | "orange" | "yellow" | "green" | "blue" | "purple" | "pink";
export const COLOUR_FAMILIES: ColourFamily[] = ["neutral", "brown", "red", "orange", "yellow", "green", "blue", "purple", "pink"];

/** Neutrals pair with almost anything: low saturation, near black/white, navy, and camel/beige. */
export function isNeutral(hex: string): boolean {
  const { h, s, l } = hexToHsl(hex);
  if (s < 0.15 || l < 0.12 || l > 0.93) return true;
  if (h >= 200 && h <= 235 && l < 0.3) return true; // navy
  if (h >= 20 && h <= 45 && s < 0.45 && l > 0.45) return true; // camel / beige / tan
  return false;
}

export function colourFamily(hex: string): ColourFamily {
  if (isNeutral(hex)) return "neutral";
  const { h, s, l } = hexToHsl(hex);
  if (h >= 15 && h < 45 && (l < 0.45 || s < 0.5)) return "brown";
  if (h < 15 || h >= 345) return l > 0.7 ? "pink" : "red";
  if (h < 45) return "orange";
  if (h < 70) return "yellow";
  if (h < 170) return "green";
  if (h < 255) return "blue";
  if (h < 290) return "purple";
  return "pink";
}

function hueGap(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

export interface Harmony {
  score: number;
  kind: "neutral" | "monochrome" | "analogous" | "complementary" | "triadic" | "contrast";
  reason: string;
}

/** How well two colours sit together, 0..1, with a human reason. */
export function harmony(a: string, b: string): Harmony {
  const na = isNeutral(a);
  const nb = isNeutral(b);
  const ca = nameColour(a);
  const cb = nameColour(b);
  if (na && nb) return { score: 0.85, kind: "neutral", reason: `${ca} and ${cb} are both neutrals` };
  if (na || nb) return { score: 0.9, kind: "neutral", reason: `${na ? ca : cb} is a neutral that grounds ${na ? cb : ca}` };
  const ha = hexToHsl(a);
  const hb = hexToHsl(b);
  const gap = hueGap(ha.h, hb.h);
  if (gap <= 15) {
    const contrast = Math.abs(ha.l - hb.l);
    return contrast > 0.15
      ? { score: 0.9, kind: "monochrome", reason: `tonal ${ca} and ${cb}: same hue, different depth` }
      : { score: 0.75, kind: "monochrome", reason: `${ca} and ${cb} are very close; add texture to separate them` };
  }
  if (gap <= 45) return { score: 0.8, kind: "analogous", reason: `${ca} and ${cb} are neighbours on the colour wheel` };
  if (gap >= 150) return { score: 0.75, kind: "complementary", reason: `${ca} and ${cb} are complementary: bold but balanced` };
  if (gap >= 105 && gap <= 135) return { score: 0.6, kind: "triadic", reason: `${ca} and ${cb} form a playful triadic pair` };
  return { score: 0.35, kind: "contrast", reason: `${ca} and ${cb} may compete for attention` };
}

/** Average pairwise harmony, with a penalty for more than two loud colours. */
export function outfitHarmony(hexes: string[]): { score: number; reason: string } {
  if (hexes.length < 2) return { score: 0.8, reason: "single piece" };
  let total = 0;
  let pairs = 0;
  let worst: Harmony | null = null;
  let best: Harmony | null = null;
  for (let i = 0; i < hexes.length; i++) {
    for (let j = i + 1; j < hexes.length; j++) {
      const h = harmony(hexes[i], hexes[j]);
      total += h.score;
      pairs++;
      if (!worst || h.score < worst.score) worst = h;
      if (!best || h.score > best.score) best = h;
    }
  }
  const loud = new Set(hexes.filter((h) => !isNeutral(h)).map(colourFamily));
  const penalty = loud.size > 2 ? 0.15 * (loud.size - 2) : 0;
  const score = clamp(total / pairs - penalty);
  const reason =
    penalty > 0
      ? `${loud.size} bold colour families compete; ${worst?.reason ?? ""}`
      : score >= 0.75
        ? (best?.reason ?? "balanced colours")
        : (worst?.reason ?? "mixed colours");
  return { score, reason };
}

// ---------- Palette ----------

export interface PaletteFit {
  score: number;
  nearest: { hex: string; name: string };
  distance: number;
  avoided: boolean;
  reason: string;
}

/** How well a colour fits a personal palette, 0..1. */
export function paletteFit(hex: string, palette: Palette): PaletteFit {
  let nearest = palette.colors[0];
  let distance = Infinity;
  for (const c of palette.colors) {
    const d = colourDistance(hex, c.hex);
    if (d < distance) {
      distance = d;
      nearest = c;
    }
  }
  const avoided = palette.avoid.some((c) => colourDistance(hex, c.hex) < 12);
  let score = clamp(1 - (distance - 8) / 40);
  if (isNeutral(hex)) score = Math.max(score, 0.6); // neutrals are forgiving
  if (avoided) score = Math.min(score, 0.25);
  const name = nameColour(hex);
  const reason = avoided
    ? `${name} is on the "use sparingly" list for ${palette.name}`
    : score >= 0.75
      ? `${name} is close to ${nearest.name}, a ${palette.name} colour`
      : score >= 0.45
        ? `${name} is near ${nearest.name}; wear it away from the face`
        : `${name} is outside the ${palette.name} palette`;
  return { score, nearest, distance, avoided, reason };
}

/** Palette shades that keep the look of `hex` but suit the palette better. */
export function colourAlternatives(hex: string, palette: Palette, n = 3): { hex: string; name: string; why: string }[] {
  const src = hexToHsl(hex);
  return palette.colors
    .map((c) => {
      const hsl = hexToHsl(c.hex);
      const hueCost = isNeutral(hex) || isNeutral(c.hex) ? 60 : hueGap(src.h, hsl.h);
      const cost = hueCost * 0.6 + colourDistance(hex, c.hex) * 0.4;
      return { ...c, cost };
    })
    .sort((a, b) => a.cost - b.cost)
    .slice(0, n)
    .map(({ hex: h, name }) => ({ hex: h, name, why: `keeps the ${nameColour(hex)} mood in a ${palette.name} shade` }));
}

// ---------- Closet-level colour ----------

/** How well one garment's colour works with the rest of the closet. */
export function closetColourCompatibility(garment: Pick<Garment, "id" | "colorHex" | "category">, closet: Garment[]) {
  const others = closet.filter((g) => g.id !== garment.id && g.category !== garment.category);
  if (others.length === 0) return { score: 0, goesWith: [] as Garment[], total: 0, reason: "Add more pieces to compare." };
  const scored = others.map((g) => ({ g, h: harmony(garment.colorHex, g.colorHex) }));
  const goesWith = scored.filter((s) => s.h.score >= 0.75).map((s) => s.g);
  const score = scored.reduce((a, s) => a + s.h.score, 0) / scored.length;
  const share = Math.round((goesWith.length / others.length) * 100);
  return {
    score,
    goesWith,
    total: others.length,
    reason: `${nameColour(garment.colorHex)} pairs easily with ${goesWith.length} of ${others.length} pieces (${share}%).`,
  };
}

export interface ColourMap {
  families: { family: ColourFamily; count: number; share: number; swatches: string[] }[];
  missingFamilies: ColourFamily[];
  paletteGaps: { hex: string; name: string }[];
}

export function closetColourMap(closet: Garment[], palette?: Palette): ColourMap {
  const counts = new Map<ColourFamily, string[]>();
  for (const g of closet) {
    const fam = colourFamily(g.colorHex);
    counts.set(fam, [...(counts.get(fam) ?? []), g.colorHex]);
  }
  const total = Math.max(1, closet.length);
  const families = COLOUR_FAMILIES.filter((f) => counts.has(f))
    .map((family) => {
      const sw = counts.get(family) ?? [];
      return { family, count: sw.length, share: sw.length / total, swatches: sw.slice(0, 6) };
    })
    .sort((a, b) => b.count - a.count);
  const missingFamilies = COLOUR_FAMILIES.filter((f) => !counts.has(f));
  const paletteGaps = palette ? palette.colors.filter((c) => !closet.some((g) => colourDistance(g.colorHex, c.hex) < 20)) : [];
  return { families, missingFamilies, paletteGaps };
}

/**
 * Dominant colour of an RGBA pixel buffer, ignoring transparent and
 * near-white background pixels (typical for product photos).
 */
export function dominantColour(pixels: Uint8ClampedArray | number[]): string {
  const buckets = new Map<string, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const a = pixels[i + 3];
    if (a < 128) continue;
    if (r > 235 && g > 235 && b > 235) continue;
    const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
    const e = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    e.n++;
    e.r += r;
    e.g += g;
    e.b += b;
    buckets.set(key, e);
  }
  let best: { n: number; r: number; g: number; b: number } | null = null;
  for (const e of buckets.values()) if (!best || e.n > best.n) best = e;
  if (!best) return "#f5f5f5";
  return rgbToHex({ r: best.r / best.n, g: best.g / best.n, b: best.b / best.n });
}

/** Average brightness 0..255 and a simple lighting verdict for colour analysis. */
export function lightingCheck(pixels: Uint8ClampedArray | number[]): { brightness: number; cast: number; verdict: "ok" | "too-dark" | "too-bright" | "colour-cast" } {
  let sum = 0;
  let rs = 0;
  let bs = 0;
  let n = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    rs += r;
    bs += b;
    n++;
  }
  if (n === 0) return { brightness: 0, cast: 0, verdict: "too-dark" };
  const brightness = sum / n;
  const cast = (rs - bs) / n;
  const verdict = brightness < 70 ? "too-dark" : brightness > 215 ? "too-bright" : Math.abs(cast) > 45 ? "colour-cast" : "ok";
  return { brightness, cast, verdict };
}
