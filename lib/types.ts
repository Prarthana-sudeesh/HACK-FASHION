// Shared domain types. Pure data: no browser or server APIs here.

export const CATEGORIES = ["top", "bottom", "dress", "outerwear", "shoes", "accessory"] as const;
export type Category = (typeof CATEGORIES)[number];

export const PATTERNS = ["solid", "striped", "checked", "floral", "animal", "graphic", "print", "textured"] as const;
export type Pattern = (typeof PATTERNS)[number];

export const OCCASIONS = ["casual", "university", "work", "party", "formal", "sport"] as const;
export type Occasion = (typeof OCCASIONS)[number];

export const AESTHETICS = [
  "minimalist",
  "classic",
  "old-money",
  "streetwear",
  "y2k",
  "boho",
  "sporty",
  "romantic",
  "edgy",
  "preppy",
  "western",
  "gorpcore",
] as const;
export type Aesthetic = (typeof AESTHETICS)[number];

export const FITS = ["oversized", "relaxed", "regular", "slim", "cropped"] as const;
export type Fit = (typeof FITS)[number];

export const DEPARTMENTS = ["womenswear", "menswear", "any"] as const;
export type Department = (typeof DEPARTMENTS)[number];

/** Sizes and fit used to target sourcing searches. Free text, e.g. "M", "W30", "UK 10". */
export interface FitProfile {
  department: Department;
  fit: Fit;
  sizes: { top?: string; bottom?: string; dress?: string; shoes?: string };
}

/** 1 = very light (vest top) … 5 = very warm (wool coat). */
export type Warmth = 1 | 2 | 3 | 4 | 5;

export interface Garment {
  id: string;
  name: string;
  category: Category;
  colorHex: string;
  colorName: string;
  pattern: Pattern;
  styles: Aesthetic[];
  occasions: Occasion[];
  warmth: Warmth;
  /** Purchase price in the user's currency, if known. */
  price?: number;
  wears: number;
  /** ISO date of the last wear. */
  lastWorn?: string;
  createdAt: string;
  /** Data URL (user upload) or a /samples/… path (bundled sample). */
  image: string;
  tagSource: "ai" | "mock" | "manual" | "legacy";
  secondHand?: boolean;
  sample?: boolean;
}

/** The fields a tagger (AI, mock or the user) fills in before saving. */
export type GarmentTags = Pick<Garment, "name" | "category" | "colorHex" | "colorName" | "pattern" | "styles" | "occasions" | "warmth">;

/** An outfit is a set of garment ids, one per slot at most. */
export interface Outfit {
  top?: string;
  bottom?: string;
  dress?: string;
  outerwear?: string;
  shoes?: string;
  accessory?: string;
}

export interface Palette {
  id: string;
  name: string;
  description: string;
  colors: { hex: string; name: string }[];
  avoid: { hex: string; name: string }[];
}

export interface ScoreFactor {
  key: "occasion" | "weather" | "harmony" | "freshness" | "palette";
  label: string;
  /** 0..1 */
  score: number;
  weight: number;
  reason: string;
}

export interface ScoredOutfit {
  outfit: Outfit;
  total: number;
  factors: ScoreFactor[];
}

export interface StyleProfile {
  aesthetics: Aesthetic[];
  paletteId?: string;
  paletteSource?: "ai" | "mock" | "manual";
  /** Use the palette as an extra scoring factor in the planner. */
  usePaletteInPlanner: boolean;
  /** The user's own photo for try-on (data URL, stays on this device). */
  personPhoto?: string;
  /** ISO timestamp of the consent given for personPhoto. */
  personConsentAt?: string;
  currency: string;
  /** Sizes and fit preference for sourcing (optional: older profiles have none). */
  fitProfile?: FitProfile;
}

export interface LookbookEntry {
  id: string;
  label: string;
  garmentIds: string[];
  resultUrl?: string;
  /** Try-on result URLs expire after 24 h. */
  expiresAt?: string;
  mock?: boolean;
  createdAt: string;
  source: "stylist" | "inspire" | "buy" | "trend" | "thrift";
}

// ---------- Inspiration ----------

export interface InspirationPiece {
  category: Category;
  description: string;
  colorHex: string;
  colorName: string;
  pattern: Pattern;
  silhouette: string;
  styles: Aesthetic[];
}

export interface InspirationBreakdown {
  aesthetic: Aesthetic;
  aestheticNotes: string;
  pieces: InspirationPiece[];
  accessories: string[];
  palette: { hex: string; name: string }[];
  source: "ai" | "mock";
}

// ---------- Trends ----------

export const TREND_STAGES = ["emerging", "rising", "mainstream", "fading"] as const;
export type TrendStage = (typeof TREND_STAGES)[number];

export interface Trend {
  id: string;
  name: string;
  description: string;
  stage: TrendStage;
  longevity: "microtrend" | "lasting";
  keyGarments: { category: Category; description: string }[];
  colors: { hex: string; name: string }[];
  aesthetic: Aesthetic;
  sources: { title: string; url: string }[];
  updatedAt: string;
}
