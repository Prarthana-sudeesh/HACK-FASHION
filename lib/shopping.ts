// Shopping data: search queries and deep links. No scraping and no invented
// products or prices: prices only ever come from an official API.

import { nameColour } from "./colors";
import type { Category, Garment, InspirationPiece, Pattern } from "./types";

export type ShoppingKind = "thrift" | "budget";

export interface SearchLink {
  site: string;
  url: string;
  query: string;
  secondHand: boolean;
}

/** A real product returned by an official API. Never constructed by hand. */
export interface ApiProduct {
  title: string;
  url: string;
  price: { value: number; currency: string };
  condition?: string;
  imageUrl?: string;
  site: string;
}

export interface ShoppingResult {
  provider: string;
  queries: string[];
  links: SearchLink[];
  products: ApiProduct[];
  note: string;
}

export interface ShoppingProvider {
  readonly id: string;
  search(query: ShoppingQuery): Promise<ShoppingResult>;
}

export interface ShoppingQuery {
  description: string;
  category: Category;
  colorHex?: string;
  pattern?: Pattern;
  kind: ShoppingKind;
}

const NOUN: Record<Category, string> = {
  top: "top",
  bottom: "trousers",
  dress: "dress",
  outerwear: "jacket",
  shoes: "shoes",
  accessory: "bag",
};

/** Short, targeted search phrases for a piece. */
export function buildQueries(q: ShoppingQuery): string[] {
  const colour = q.colorHex ? nameColour(q.colorHex) : "";
  const desc = q.description.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
  const words = desc.split(" ").slice(0, 5).join(" ");
  const noun = NOUN[q.category];
  const pattern = q.pattern && q.pattern !== "solid" ? q.pattern : "";
  const base = [colour && !words.includes(colour) ? colour : "", pattern && !words.includes(pattern) ? pattern : "", words || noun]
    .filter(Boolean)
    .join(" ");
  const queries = q.kind === "thrift" ? [base, `vintage ${base}`, `${colour} ${noun}`.trim()] : [base, `${colour} ${noun}`.trim()];
  return [...new Set(queries.map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean))];
}

const enc = encodeURIComponent;

export const THRIFT_SITES: { site: string; build: (q: string) => string }[] = [
  { site: "eBay (pre-owned)", build: (q) => `https://www.ebay.co.uk/sch/i.html?_nkw=${enc(q)}&LH_ItemCondition=3000` },
  { site: "Vinted", build: (q) => `https://www.vinted.co.uk/catalog?search_text=${enc(q)}` },
  { site: "Depop", build: (q) => `https://www.depop.com/search/?q=${enc(q)}` },
  { site: "Oxfam Online Shop", build: (q) => `https://onlineshop.oxfam.org.uk/search?q=${enc(q)}` },
  { site: "Etsy (vintage)", build: (q) => `https://www.etsy.com/search?q=${enc(`vintage ${q}`)}` },
];

export const BUDGET_SITES: { site: string; build: (q: string) => string }[] = [
  { site: "Google Shopping", build: (q) => `https://www.google.com/search?tbm=shop&q=${enc(q)}` },
  { site: "ASOS", build: (q) => `https://www.asos.com/search/?q=${enc(q)}` },
  { site: "Aelfric Eden", build: (q) => `https://www.aelfriceden.com/search?q=${enc(q)}` },
  { site: "Uniqlo", build: (q) => `https://www.uniqlo.com/uk/en/search?q=${enc(q)}` },
];

export function buildLinks(q: ShoppingQuery): SearchLink[] {
  const [primary] = buildQueries(q);
  const thrift = THRIFT_SITES.map((s) => ({ site: s.site, url: s.build(primary), query: primary, secondHand: true }));
  if (q.kind === "thrift") return thrift;
  const budget = BUDGET_SITES.map((s) => ({ site: s.site, url: s.build(primary), query: primary, secondHand: false }));
  return [...budget, ...thrift.slice(0, 2)];
}

/** Default provider: search links only, works with no keys. */
export class LinksProvider implements ShoppingProvider {
  readonly id = "links";
  async search(q: ShoppingQuery): Promise<ShoppingResult> {
    return {
      provider: this.id,
      queries: buildQueries(q),
      links: buildLinks(q),
      products: [],
      note: "Search links only. Prices: compare on site.",
    };
  }
}

export function queryFromGarment(g: Garment, kind: ShoppingKind): ShoppingQuery {
  return { description: g.name, category: g.category, colorHex: g.colorHex, pattern: g.pattern, kind };
}

export function queryFromPiece(p: InspirationPiece, kind: ShoppingKind): ShoppingQuery {
  return { description: p.description, category: p.category, colorHex: p.colorHex, pattern: p.pattern, kind };
}
