// "Complete the look": source an AI-suggested addition second-hand (Depop, Vinted)
// or new (ASOS, Aelfric Eden), targeted by the user's sizes and fit preference.
// Search links only: no scraping, no invented products or prices.

import { nameColour } from "./colors";
import { FITS, type Category, type FitProfile, type InspirationPiece } from "./types";

export type SourceMode = "thrift" | "new";

/** A piece the stylist suggests adding to an outfit. */
export interface Addition extends InspirationPiece {
  /** Why it lifts the outfit, in one sentence. */
  why: string;
}

export interface CompletionResult {
  /** One or two sentences on the direction the additions take the outfit. */
  direction: string;
  additions: Addition[];
  source: "ai" | "mock";
}

export const DEFAULT_FIT_PROFILE: FitProfile = { department: "any", fit: "regular", sizes: {} };

export function fitProfileOf(p: { fitProfile?: FitProfile }): FitProfile {
  return { ...DEFAULT_FIT_PROFILE, ...p.fitProfile, sizes: { ...p.fitProfile?.sizes } };
}

/** The size field that applies to a category, if any (accessories are one-size). */
export function sizeKey(category: Category): keyof FitProfile["sizes"] | null {
  if (category === "top" || category === "outerwear") return "top";
  if (category === "bottom") return "bottom";
  if (category === "dress") return "dress";
  if (category === "shoes") return "shoes";
  return null;
}

export function sizeFor(category: Category, fp: FitProfile): string | undefined {
  const k = sizeKey(category);
  const v = k ? fp.sizes[k]?.trim() : undefined;
  return v ? v.slice(0, 12) : undefined;
}

const LETTER_SIZES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];

/** A plain letter size (S, M, XL…), which some stores can filter on exactly. */
export function letterSize(size: string | undefined): string | undefined {
  const s = size?.trim().toUpperCase().replace(/^SIZE\s*/, "");
  return s && LETTER_SIZES.includes(s) ? s : undefined;
}

const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Fit words only where they describe the garment (no "oversized shoes"). */
function fitWord(category: Category, fp: FitProfile, description: string): string {
  if (fp.fit === "regular" || category === "shoes" || category === "accessory") return "";
  if (fp.fit === "cropped" && !(category === "top" || category === "outerwear" || category === "bottom")) return "";
  // The piece already names its own fit (e.g. "cropped jacket"): don't contradict it.
  return FITS.some((f) => description.includes(f)) || /\b(baggy|slim|skinny|wide|boxy|fitted)\b/.test(description) ? "" : fp.fit;
}

const DEPT_WORD: Record<FitProfile["department"], string> = { womenswear: "womens", menswear: "mens", any: "" };

/** The core search phrase: fit + colour + description, at most ~7 words. */
export function additionPhrase(a: Pick<Addition, "category" | "description" | "colorHex">, fp: FitProfile): string {
  const desc = clean(a.description).split(" ").slice(0, 5).join(" ");
  const colour = nameColour(a.colorHex);
  const withColour = desc.includes(colour) ? desc : `${colour} ${desc}`;
  return [fitWord(a.category, fp, desc), withColour].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
}

export interface SourceLink {
  site: string;
  url: string;
  query: string;
  mode: SourceMode;
  /** How the user's size reached the site: an exact filter, the search text, or not at all. */
  sizeHandling: "filter" | "text" | "none";
  size?: string;
}

const enc = encodeURIComponent;

export interface SourceSite {
  site: string;
  mode: SourceMode;
  blurb: string;
  build: (a: Pick<Addition, "category" | "description" | "colorHex">, fp: FitProfile) => SourceLink;
}

function textSearch(site: string, mode: SourceMode, base: (q: string) => string, opts: { sizeInText: boolean; dept: boolean }) {
  return (a: Pick<Addition, "category" | "description" | "colorHex">, fp: FitProfile): SourceLink => {
    const size = sizeFor(a.category, fp);
    const phrase = additionPhrase(a, fp);
    const parts = [opts.dept ? DEPT_WORD[fp.department] : "", phrase, opts.sizeInText && size ? `size ${size}` : ""];
    const query = parts.filter(Boolean).join(" ");
    return { site, url: base(query), query, mode, sizeHandling: opts.sizeInText && size ? "text" : "none", size };
  };
}

export const SOURCE_SITES: SourceSite[] = [
  {
    site: "Depop",
    mode: "thrift",
    blurb: "Pre-loved and vintage from independent sellers",
    build: textSearch("Depop", "thrift", (q) => `https://www.depop.com/search/?q=${enc(q)}`, { sizeInText: true, dept: true }),
  },
  {
    site: "Vinted",
    mode: "thrift",
    blurb: "Second-hand, no seller fees",
    build: textSearch("Vinted", "thrift", (q) => `https://www.vinted.co.uk/catalog?search_text=${enc(q)}`, { sizeInText: true, dept: true }),
  },
  {
    site: "ASOS",
    mode: "new",
    blurb: "New, wide size range",
    // ASOS size filters use internal ids, so the size is left out of the search text
    // (it would match product copy, not stock). Pick your size on the product page.
    build: textSearch("ASOS", "new", (q) => `https://www.asos.com/search/?q=${enc(q)}`, { sizeInText: false, dept: true }),
  },
  {
    site: "Aelfric Eden",
    mode: "new",
    blurb: "New, streetwear label",
    build: (a, fp) => {
      const size = sizeFor(a.category, fp);
      const letter = letterSize(size);
      const query = additionPhrase(a, fp);
      // The store's search accepts an exact size filter for letter sizes (S, M, L…).
      const url = `https://www.aelfriceden.com/search?q=${enc(query)}${letter ? `&filter.v.option.size=${enc(letter)}` : ""}`;
      return { site: "Aelfric Eden", url, query, mode: "new", sizeHandling: letter ? "filter" : "none", size };
    },
  },
];

export function sourceLinks(a: Pick<Addition, "category" | "description" | "colorHex">, fp: FitProfile, mode: SourceMode): SourceLink[] {
  return SOURCE_SITES.filter((s) => s.mode === mode).map((s) => s.build(a, fp));
}

export function sizeNote(l: SourceLink): string {
  if (!l.size) return "No size set for this category";
  if (l.sizeHandling === "filter") return `Filtered to size ${l.size}`;
  if (l.sizeHandling === "text") return `Size ${l.size} added to the search: also tick it in the site's size filter`;
  return `Choose size ${l.size} on the site`;
}
