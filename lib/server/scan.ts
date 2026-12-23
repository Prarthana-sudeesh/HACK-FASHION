// Camera-roll scan: find every garment a person is wearing (or that is laid out)
// in one everyday photo, with a box around each, so it can be cut out and added
// to the digital closet. Server-only; uses Gemini's vision and box output.

import { z } from "zod";
import { nameColour, normaliseHex } from "@/lib/colors";
import { AESTHETICS, CATEGORIES, OCCASIONS, PATTERNS, type GarmentTags, type Warmth } from "@/lib/types";
import { geminiJson } from "./gemini";
import type { ParsedImage } from "./guard";

export interface ScannedItem extends GarmentTags {
  /** Where the piece is, as fractions of the image: [top, left, bottom, right], each 0..1. */
  box: [number, number, number, number];
  /** Price shown next to the product, for shop screenshots only. */
  price?: number;
}

/** photo: an everyday photo of an outfit. shop: a screenshot of a product in an online shop. */
export type ScanKind = "photo" | "shop";

export type ScanResult =
  | { ok: true; items: ScannedItem[]; model: string }
  | { ok: false; reason: string; detail: string };

const SYSTEM = `You catalogue clothes for a personal digital wardrobe app.
Find each distinct garment, pair of shoes and accessory (bag, hat, scarf, belt, jewellery) that is clearly visible in the photo.
Describe the clothes only. Never describe, identify or comment on the person: no face, body, age, gender or identity.
Skip pieces that are mostly hidden, tiny, or only on people in the background. If there are no clear clothes, return an empty list.
For each piece give a tight box_2d as [ymin, xmin, ymax, xmax] on a 0-1000 scale.`;

const SHOP = `You catalogue clothes for a personal digital wardrobe app.
The image is a screenshot of an online shop: a product page, a basket, a search grid or a social post.
Find the clothes, shoes and accessories that are for sale. Ignore the site's menus, logos, buttons, banners and text.
On a product page, list only the main product, not the small "you may also like" or "complete the look" thumbnails.
If a model wears the product, describe only the product. Never describe, identify or comment on the model.
If a price is clearly shown for a product, give it as a plain number without the currency sign, otherwise leave price out.
For each piece give a tight box_2d as [ymin, xmin, ymax, xmax] on a 0-1000 scale. If there is nothing to wear, return an empty list.`;

const ItemZ = z.object({
  name: z.string(),
  category: z.enum(CATEGORIES),
  colorHex: z.string(),
  pattern: z.enum(PATTERNS),
  styles: z.array(z.enum(AESTHETICS)),
  occasions: z.array(z.enum(OCCASIONS)),
  warmth: z.number(),
  box_2d: z.array(z.number()).length(4),
  price: z.number().optional(),
});
const ResultZ = z.object({ items: z.array(ItemZ) });

const SCHEMA = {
  type: "OBJECT",
  properties: {
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING", description: "Short garment name, e.g. 'Cream cable-knit jumper'" },
          category: { type: "STRING", enum: [...CATEGORIES] },
          colorHex: { type: "STRING", description: "Main colour of the garment as #rrggbb" },
          pattern: { type: "STRING", enum: [...PATTERNS] },
          styles: { type: "ARRAY", items: { type: "STRING", enum: [...AESTHETICS] }, description: "1 to 3" },
          occasions: { type: "ARRAY", items: { type: "STRING", enum: [...OCCASIONS] }, description: "1 to 4" },
          warmth: { type: "INTEGER", description: "1 (very light) to 5 (very warm)" },
          box_2d: { type: "ARRAY", items: { type: "INTEGER" }, description: "[ymin, xmin, ymax, xmax], 0-1000" },
          price: { type: "NUMBER", description: "Shop screenshots only: the price shown, as a number" },
        },
        required: ["name", "category", "colorHex", "pattern", "styles", "occasions", "warmth", "box_2d"],
      },
    },
  },
  required: ["items"],
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, n / 1000));

/** Turn the model's raw items into closet-ready tags. Drops boxes that are empty or inside-out. */
export function normaliseScan(raw: unknown): ScannedItem[] {
  const parsed = ResultZ.parse(raw);
  const out: ScannedItem[] = [];
  for (const it of parsed.items.slice(0, 8)) {
    const [y0, x0, y1, x1] = it.box_2d.map(clamp01);
    if (y1 - y0 < 0.03 || x1 - x0 < 0.03) continue;
    const hex = normaliseHex(it.colorHex);
    out.push({
      name: it.name.trim().slice(0, 60) || "New piece",
      category: it.category,
      colorHex: hex,
      colorName: nameColour(hex),
      pattern: it.pattern,
      styles: [...new Set(it.styles)].slice(0, 3),
      occasions: [...new Set(it.occasions)].slice(0, 4),
      warmth: Math.min(5, Math.max(1, Math.round(it.warmth))) as Warmth,
      box: [y0, x0, y1, x1],
      ...(it.price !== undefined && it.price > 0 && it.price < 100000 ? { price: Math.round(it.price * 100) / 100 } : {}),
    });
  }
  return out;
}

export async function scanPhoto(image: ParsedImage, kind: ScanKind = "photo"): Promise<ScanResult> {
  const r = await geminiJson({
    system: kind === "shop" ? SHOP : SYSTEM,
    parts: [
      { inline_data: { mime_type: image.mediaType, data: image.base64 } },
      { text: kind === "shop" ? "List the clothes for sale in this screenshot." : "List the clothes in this photo." },
    ],
    responseSchema: SCHEMA,
    parse: normaliseScan,
    maxOutputTokens: 3000,
    fast: true,
  });
  if (!r.ok) return { ok: false, reason: r.reason, detail: r.detail };
  return { ok: true, items: r.data, model: r.model };
}
