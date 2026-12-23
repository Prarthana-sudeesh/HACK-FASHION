// Client side of the camera-roll scan: spot pieces the closet already has, and
// merge the same piece seen in several photos, so the review list stays short.

import { colourDistance } from "./colors";
import type { Garment, GarmentTags } from "./types";

type Tagged = Pick<GarmentTags, "category" | "colorHex" | "pattern">;

/** Same kind of piece, same pattern and near-identical colour. */
export function samePiece(a: Tagged, b: Tagged): boolean {
  return a.category === b.category && a.pattern === b.pattern && colourDistance(a.colorHex, b.colorHex) < 14;
}

/** The closet piece this looks like, if any (sample pieces don't count). */
export function alreadyOwned(item: Tagged, closet: Garment[]): Garment | undefined {
  return closet.find((g) => !g.sample && samePiece(g, item));
}

/** Keep the first of each piece that turns up in more than one photo. */
export function mergeRepeats<T extends Tagged>(items: T[]): { item: T; seen: number }[] {
  const out: { item: T; seen: number }[] = [];
  for (const it of items) {
    const hit = out.find((o) => samePiece(o.item, it));
    if (hit) hit.seen += 1;
    else out.push({ item: it, seen: 1 });
  }
  return out;
}
