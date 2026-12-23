// Deterministic stand-ins for the AI features, used when ANTHROPIC_API_KEY is
// not set (or the AI call fails), so every module still demos. Pure functions.

import { colourDistance, colourFamily, hexToHsl, nameColour, normaliseHex } from "./colors";
import type { CompletionResult } from "./sourcing";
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

// ---------- Complete the look ----------

type AddSlot = "outerwear" | "shoes" | "accessory" | "accessory2" | "top" | "bottom" | "dress";

const ADDITION_WORDS: Record<Aesthetic, Record<AddSlot, [string, string]>> = {
  minimalist: {
    outerwear: ["longline wool coat", "long, clean-lined"],
    shoes: ["leather slip-on loafers", "sleek"],
    accessory: ["structured leather tote", "boxy"],
    accessory2: ["thin leather belt", "slim"],
    top: ["fine-knit crew neck jumper", "relaxed"],
    bottom: ["wide-leg tailored trousers", "high-waisted, wide"],
    dress: ["column slip dress", "straight, midi"],
  },
  classic: {
    outerwear: ["single-breasted trench coat", "belted, knee-length"],
    shoes: ["leather penny loafers", "classic"],
    accessory: ["leather top-handle bag", "structured"],
    accessory2: ["silk square scarf", "knotted at the neck"],
    top: ["crisp poplin shirt", "regular"],
    bottom: ["straight-leg trousers", "mid-rise, straight"],
    dress: ["wrap midi dress", "fitted waist"],
  },
  "old-money": {
    outerwear: ["double-breasted wool blazer", "tailored"],
    shoes: ["suede horsebit loafers", "low-profile"],
    accessory: ["leather shoulder bag", "compact, structured"],
    accessory2: ["cashmere scarf", "draped"],
    top: ["cable-knit cashmere jumper", "relaxed"],
    bottom: ["pleated wool trousers", "high-waisted, pleated"],
    dress: ["knitted polo dress", "midi, fitted"],
  },
  streetwear: {
    outerwear: ["nylon bomber jacket", "boxy, cropped"],
    shoes: ["chunky leather trainers", "chunky sole"],
    accessory: ["nylon crossbody bag", "compact"],
    accessory2: ["fitted baseball cap", "curved brim"],
    top: ["heavyweight graphic hoodie", "oversized"],
    bottom: ["cargo trousers", "baggy, cuffed"],
    dress: ["oversized t-shirt dress", "loose"],
  },
  y2k: {
    outerwear: ["cropped faux-fur jacket", "cropped"],
    shoes: ["platform trainers", "platform sole"],
    accessory: ["mini shoulder bag", "baguette"],
    accessory2: ["tinted oval sunglasses", "small"],
    top: ["ruched mesh top", "fitted, cropped"],
    bottom: ["low-rise flared jeans", "low-rise, flared"],
    dress: ["satin slip mini dress", "bias-cut"],
  },
  boho: {
    outerwear: ["suede fringe jacket", "relaxed"],
    shoes: ["suede knee boots", "slouchy"],
    accessory: ["woven straw bag", "slouchy"],
    accessory2: ["layered pendant necklace", "layered"],
    top: ["embroidered peasant blouse", "loose"],
    bottom: ["tiered maxi skirt", "flowing"],
    dress: ["floral maxi dress", "flowing, tiered"],
  },
  sporty: {
    outerwear: ["zip-up track jacket", "regular"],
    shoes: ["retro running trainers", "low-profile"],
    accessory: ["nylon belt bag", "compact"],
    accessory2: ["ribbed sports socks", "crew length"],
    top: ["cotton quarter-zip sweatshirt", "relaxed"],
    bottom: ["wide-leg track trousers", "straight, relaxed"],
    dress: ["polo tennis dress", "pleated, short"],
  },
  romantic: {
    outerwear: ["cropped boucle jacket", "cropped"],
    shoes: ["satin ballet flats", "delicate"],
    accessory: ["pearl-handle mini bag", "small"],
    accessory2: ["satin hair bow", "soft"],
    top: ["lace-trim cami top", "fitted"],
    bottom: ["satin midi skirt", "bias-cut"],
    dress: ["puff-sleeve midi dress", "fitted bodice"],
  },
  edgy: {
    outerwear: ["leather biker jacket", "cropped, fitted"],
    shoes: ["lug-sole chelsea boots", "chunky"],
    accessory: ["studded leather shoulder bag", "compact"],
    accessory2: ["silver chain necklace", "chunky"],
    top: ["distressed band t-shirt", "boxy"],
    bottom: ["coated skinny jeans", "slim"],
    dress: ["leather slip dress", "fitted"],
  },
  preppy: {
    outerwear: ["navy wool blazer", "tailored"],
    shoes: ["leather boat shoes", "classic"],
    accessory: ["canvas tote bag", "structured"],
    accessory2: ["striped knitted tie scarf", "slim"],
    top: ["cable-knit sweater vest", "regular"],
    bottom: ["pleated mini skirt", "a-line"],
    dress: ["collared shirt dress", "belted"],
  },
  western: {
    outerwear: ["suede shacket", "boxy"],
    shoes: ["leather cowboy boots", "pointed toe"],
    accessory: ["tooled leather crossbody bag", "small"],
    accessory2: ["western buckle belt", "wide"],
    top: ["pearl-snap denim shirt", "regular"],
    bottom: ["bootcut jeans", "mid-rise, bootcut"],
    dress: ["prairie midi dress", "tiered"],
  },
  gorpcore: {
    outerwear: ["technical shell jacket", "relaxed"],
    shoes: ["trail running trainers", "chunky sole"],
    accessory: ["ripstop sling bag", "compact"],
    accessory2: ["fleece beanie", "fitted"],
    top: ["half-zip fleece", "relaxed"],
    bottom: ["convertible hiking trousers", "relaxed, tapered"],
    dress: ["technical fleece dress", "relaxed"],
  },
};

const SLOT_CATEGORY: Record<AddSlot, Category> = {
  outerwear: "outerwear",
  shoes: "shoes",
  accessory: "accessory",
  accessory2: "accessory",
  top: "top",
  bottom: "bottom",
  dress: "dress",
};

/** Deterministic "complete the look": fill the gaps, then add accents in a colour that suits the outfit. */
export function mockCompleteLook(
  outfit: { category: Category; colorHex: string; styles: Aesthetic[] }[],
  aesthetics: Aesthetic[],
  paletteColours: string[] = [],
): CompletionResult {
  const counts = new Map<Aesthetic, number>();
  for (const g of outfit) for (const s of g.styles) counts.set(s, (counts.get(s) ?? 0) + 1);
  const fromOutfit = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const lead: Aesthetic = aesthetics[0] ?? fromOutfit ?? "classic";
  const words = ADDITION_WORDS[lead];
  const have = new Set(outfit.map((g) => g.category));

  const slots: AddSlot[] = [];
  if (!have.has("dress") && !have.has("top")) slots.push("top");
  if (!have.has("dress") && !have.has("bottom")) slots.push("bottom");
  for (const s of ["outerwear", "shoes", "accessory"] as const) if (!have.has(s)) slots.push(s);
  slots.push("accessory2");
  // A complete outfit still gets three ideas: a statement layer or shoe in the lead aesthetic.
  for (const s of ["outerwear", "shoes", "accessory"] as const) if (slots.length < 3 && !slots.includes(s)) slots.unshift(s);
  const picked = slots.slice(0, 4);

  const hexes = outfit.map((g) => normaliseHex(g.colorHex));
  const allNeutral = hexes.every((h) => colourFamily(h) === "neutral" || colourFamily(h) === "brown");
  const paletteAccent = paletteColours.map(normaliseHex).find((h) => colourFamily(h) !== "neutral");
  const ruleColours = AESTHETIC_RULES[lead].colours;
  const accent = paletteAccent ?? ruleColours.find((h) => colourFamily(h) !== "neutral") ?? "#6d1a2a";
  const anchor = paletteColours.map(normaliseHex).find((h) => colourFamily(h) === "neutral" || colourFamily(h) === "brown") ?? ruleColours[0];
  const leather = "#6b4423";

  const additions = picked.map((slot, i) => {
    const [noun, silhouette] = words[slot];
    // One accent piece (the first if the outfit is all neutrals), the rest anchor it.
    const hex = allNeutral && i === 0 ? accent : slot === "shoes" || slot === "accessory" ? (i % 2 ? leather : anchor) : i === 1 ? accent : anchor;
    const colourName = nameColour(hex);
    const why =
      allNeutral && i === 0
        ? `A ${colourName} ${noun} gives an all-neutral outfit one point of colour without changing its mood.`
        : slot === "shoes" || slot === "accessory" || slot === "accessory2"
          ? hexes.some((h) => colourDistance(h, hex) < 15)
            ? `A ${noun} finishes the outfit and repeats a colour already in it, so it looks deliberate.`
            : `A ${colourName} ${noun} finishes the outfit with a ${lead.replace("-", " ")} detail it doesn't have yet.`
          : `A ${noun} adds a layer with the ${lead.replace("-", " ")} shape this outfit is close to.`;
    return {
      category: SLOT_CATEGORY[slot],
      description: `${colourName} ${noun}`,
      colorHex: hex,
      colorName: colourName,
      pattern: "solid" as Pattern,
      silhouette,
      styles: [lead],
      why,
    };
  });
  return {
    direction: `Mock suggestions (no AI key set): pushes the outfit towards ${lead.replace("-", " ")}, with ${picked.length} pieces chosen to fill missing roles first. Add ANTHROPIC_API_KEY for styled AI picks.`,
    additions,
    source: "mock",
  };
}
