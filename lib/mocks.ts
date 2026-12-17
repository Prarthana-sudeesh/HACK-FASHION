// Deterministic stand-ins for the AI features, used when ANTHROPIC_API_KEY is
// not set (or the AI call fails), so every module still demos. Pure functions.

import { colourFamily, hexToHsl, nameColour, normaliseHex } from "./colors";
import type { Aesthetic, Category, GarmentTags, InspirationBreakdown, InspirationPiece, Occasion, Pattern, Trend, Warmth } from "./types";

const KEYWORDS: [RegExp, Category][] = [
  [/dress|gown/i, "dress"],
  [/coat|jacket|blazer|trench|parka|cardigan/i, "outerwear"],
  [/jean|trouser|pant|skirt|short|chino|jogger|legging/i, "bottom"],
  [/shoe|boot|trainer|sneaker|loafer|heel|sandal|flat/i, "shoes"],
  [/bag|tote|scarf|belt|hat|necklace|earring|glasses/i, "accessory"],
  [/tee|shirt|top|blouse|knit|sweater|jumper|hoodie|polo|vest/i, "top"],
];

export function guessCategory(hint: string): Category {
  for (const [re, cat] of KEYWORDS) if (re.test(hint)) return cat;
  return "top";
}

const DEFAULT_OCCASIONS: Record<Category, Occasion[]> = {
  top: ["casual", "university"],
  bottom: ["casual", "university"],
  dress: ["casual", "party"],
  outerwear: ["casual", "university", "work"],
  shoes: ["casual", "university"],
  accessory: ["casual", "work", "university"],
};

const DEFAULT_WARMTH: Record<Category, Warmth> = { top: 2, bottom: 3, dress: 2, outerwear: 4, shoes: 2, accessory: 1 };

function cleanHint(hint: string): string {
  return hint
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b(img|image|photo|dsc|screenshot)\b/gi, "")
    .replace(/\d+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Mock auto-tagging: colour from the image pixels (computed on the device), the rest from the file name. */
export function mockTags(colorHex: string, hint = ""): GarmentTags {
  const hex = normaliseHex(colorHex);
  const category = guessCategory(hint);
  const colorName = nameColour(hex);
  const cleaned = cleanHint(hint);
  const pattern: Pattern = /stripe|breton/i.test(hint) ? "striped" : /floral|flower/i.test(hint) ? "floral" : /check|plaid|tartan/i.test(hint) ? "checked" : /leopard|animal/i.test(hint) ? "animal" : "solid";
  const styles: Aesthetic[] = colourFamily(hex) === "neutral" ? ["minimalist", "classic"] : ["classic"];
  return {
    name: cleaned ? cleaned.replace(/^\w/, (c) => c.toUpperCase()) : `${colorName.replace(/^\w/, (c) => c.toUpperCase())} ${category}`,
    category,
    colorHex: hex,
    colorName,
    pattern,
    styles,
    occasions: DEFAULT_OCCASIONS[category],
    warmth: DEFAULT_WARMTH[category],
  };
}

/** Mock outfit breakdown from the dominant colours of an inspiration image. */
export function mockBreakdown(colours: string[]): InspirationBreakdown {
  const c = colours.length ? colours.map(normaliseHex) : ["#1f2a44", "#f8f8f6", "#c19a6b"];
  const at = (i: number) => c[i % c.length];
  const piece = (category: Category, i: number, silhouette: string): InspirationPiece => ({
    category,
    colorHex: at(i),
    colorName: nameColour(at(i)),
    description: `${nameColour(at(i))} ${silhouette}`,
    pattern: "solid",
    silhouette,
    styles: ["classic"],
  });
  return {
    aesthetic: "classic",
    aestheticNotes: "Mock analysis from the image's main colours (no AI key set). Add ANTHROPIC_API_KEY for a real breakdown.",
    pieces: [piece("outerwear", 0, "relaxed jacket"), piece("top", 1, "simple top"), piece("bottom", 2, "straight trousers"), piece("shoes", 3, "everyday shoes")],
    accessories: ["simple bag"],
    palette: c.slice(0, 4).map((hex) => ({ hex, name: nameColour(hex) })),
    source: "mock",
  };
}

// ---------- Aesthetic translation ----------

const AESTHETIC_RULES: Record<Aesthetic, { colours: string[]; words: string; keep: string }> = {
  minimalist: { colours: ["#f8f8f6", "#111111", "#c8c8c8", "#d8c3a0"], words: "clean-lined", keep: "the silhouette, minus the noise" },
  classic: { colours: ["#1f2a44", "#f8f8f6", "#c19a6b"], words: "timeless", keep: "the proportions" },
  "old-money": { colours: ["#1f2a44", "#efe3c8", "#c19a6b", "#2e5a3a"], words: "tailored, fine-knit", keep: "the colour story, made quieter" },
  streetwear: { colours: ["#111111", "#8a8a8a", "#6b6b2f"], words: "oversized", keep: "the attitude" },
  y2k: { colours: ["#e88ab0", "#c0c0c8", "#a9c7e3"], words: "low-rise, shiny", keep: "the playfulness" },
  boho: { colours: ["#c46a4a", "#efe3c8", "#b5895a"], words: "flowing, fringed", keep: "the ease" },
  sporty: { colours: ["#1f2a44", "#f8f8f6", "#c8102e"], words: "technical, track-style", keep: "the comfort" },
  romantic: { colours: ["#f2c4c8", "#efe3c8", "#c8b6e2"], words: "soft, lace-trimmed", keep: "the softness" },
  edgy: { colours: ["#111111", "#6d1a2a", "#36454f"], words: "leather, sharp", keep: "the contrast" },
  preppy: { colours: ["#1f2a44", "#f8f8f6", "#2e5a3a", "#6d1a2a"], words: "collared, pleated", keep: "the polish" },
  western: { colours: ["#b5895a", "#4a6b8f", "#efe3c8"], words: "suede, western-detailed", keep: "the texture" },
  gorpcore: { colours: ["#6b6b2f", "#36454f", "#e8772e"], words: "technical, outdoor", keep: "the practicality" },
};

export interface Translation {
  summary: string;
  keep: string[];
  pieces: InspirationPiece[];
  source: "ai" | "mock";
}

export function mockTranslate(pieces: InspirationPiece[], target: Aesthetic, paletteColours: string[] = []): Translation {
  const rule = AESTHETIC_RULES[target];
  const colours = paletteColours.length ? paletteColours : rule.colours;
  return {
    summary: `The same outfit, re-read as ${target.replace("-", " ")}: ${rule.words} pieces that keep ${rule.keep}.`,
    keep: [rule.keep, "the number of layers", "the overall proportions"],
    pieces: pieces.map((p, i) => {
      // Keep neutrals neutral; re-colour accents with the target aesthetic's colours.
      const hex = colourFamily(p.colorHex) === "neutral" && !paletteColours.length ? p.colorHex : colours[i % colours.length];
      return {
        ...p,
        colorHex: hex,
        colorName: nameColour(hex),
        description: `${rule.words} ${nameColour(hex)} ${p.silhouette}`,
        styles: [target],
      };
    }),
    source: "mock",
  };
}

// ---------- Colour analysis ----------

export interface ColourAnalysis {
  undertone: "warm" | "cool" | "neutral";
  depth: "light" | "medium" | "deep";
  contrast: "low" | "medium" | "high";
  paletteId: "spring" | "summer" | "autumn" | "winter";
  confidence: number;
  lighting: "ok" | "too-dark" | "too-bright" | "colour-cast";
  notes: string;
  source: "ai" | "mock";
}

/** Mock colour analysis from the photo's average colour and brightness (computed on device). */
export function mockColourAnalysis(avgHex: string, brightness: number, lighting: ColourAnalysis["lighting"]): ColourAnalysis {
  const { h, l } = hexToHsl(avgHex);
  const warm = (h >= 0 && h <= 50) || h >= 340;
  const undertone: ColourAnalysis["undertone"] = warm ? "warm" : h > 180 && h < 300 ? "cool" : "neutral";
  const depth: ColourAnalysis["depth"] = l > 0.62 ? "light" : l < 0.38 ? "deep" : "medium";
  const contrast: ColourAnalysis["contrast"] = brightness > 170 ? "low" : brightness < 100 ? "high" : "medium";
  const paletteId = undertone === "warm" ? (depth === "deep" ? "autumn" : "spring") : depth === "deep" ? "winter" : "summer";
  return {
    undertone,
    depth,
    contrast,
    paletteId,
    confidence: lighting === "ok" ? 0.4 : 0.2,
    lighting,
    notes: "Mock estimate from the photo's average colour (no AI key set). Treat it as a starting point and pick the palette you like.",
    source: "mock",
  };
}

// ---------- Trend explanation ----------

export interface TrendExplanation {
  summary: string;
  howToWear: string[];
  caution: string;
  source: "ai" | "mock";
}

export function mockTrendExplanation(trend: Trend, ownedNames: string[]): TrendExplanation {
  const how = ownedNames.length
    ? ownedNames.slice(0, 3).map((n) => `Start with your ${n}.`)
    : [`Start with one key piece: ${trend.keyGarments[0]?.description ?? "a statement piece"}.`];
  return {
    summary: `${trend.name}: ${trend.description}`,
    howToWear: [...how, `Keep the rest simple so the ${trend.name.toLowerCase()} element stands out.`],
    caution:
      trend.longevity === "microtrend"
        ? "Editorial estimate: likely a microtrend. Try it with what you own or second-hand before buying new."
        : "Editorial estimate: likely to last, so a considered purchase can earn its place.",
    source: "mock",
  };
}
