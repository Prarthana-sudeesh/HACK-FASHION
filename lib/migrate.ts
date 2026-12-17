// Pure data migrations for on-device storage (IndexedDB). Tested in tests/migrate.test.ts.

import { nameColour, normaliseHex } from "./colors";
import { mockTags } from "./mocks";
import { CATEGORIES, type Category, type Garment, type StyleProfile } from "./types";

export const SCHEMA_VERSION = 2;

/** Closet item shape written by v1 (before auto-tagging). */
export interface V1Garment {
  id: string;
  name?: string;
  category?: string;
  color?: string;
  image?: string;
  price?: number;
  wears?: number;
  lastWorn?: string;
  addedAt?: string;
}

const isCategory = (c: unknown): c is Category => typeof c === "string" && (CATEGORIES as readonly string[]).includes(c);

/** v1 → v2: keep everything the user entered, infer the new tag fields. Idempotent. */
export function migrateGarment(raw: V1Garment | Garment, now = new Date()): Garment {
  if ("tagSource" in raw && raw.tagSource) return raw as Garment; // already v2
  const v1 = raw as V1Garment;
  const hex = normaliseHex(v1.color ?? "#808080");
  const inferred = mockTags(hex, `${v1.name ?? ""} ${v1.category ?? ""}`);
  const category = isCategory(v1.category) ? v1.category : inferred.category;
  const withCategory = mockTags(hex, category);
  return {
    id: v1.id,
    name: v1.name?.trim() || inferred.name,
    category,
    colorHex: hex,
    colorName: nameColour(hex),
    pattern: inferred.pattern,
    styles: inferred.styles,
    occasions: withCategory.occasions,
    warmth: withCategory.warmth,
    price: typeof v1.price === "number" && v1.price >= 0 ? v1.price : undefined,
    wears: typeof v1.wears === "number" && v1.wears >= 0 ? Math.floor(v1.wears) : 0,
    lastWorn: v1.lastWorn,
    createdAt: v1.addedAt ?? now.toISOString(),
    image: v1.image ?? "",
    tagSource: "legacy",
  };
}

export function migrateCloset(items: unknown, now = new Date()): Garment[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((x): x is V1Garment => typeof x === "object" && x !== null && typeof (x as { id?: unknown }).id === "string")
    .map((x) => migrateGarment(x, now));
}

export const DEFAULT_PROFILE: StyleProfile = {
  aesthetics: [],
  usePaletteInPlanner: false,
  currency: "£",
};

export function migrateProfile(raw: unknown): StyleProfile {
  if (typeof raw !== "object" || raw === null) return { ...DEFAULT_PROFILE };
  return { ...DEFAULT_PROFILE, ...(raw as Partial<StyleProfile>) };
}
