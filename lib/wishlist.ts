// Shop screenshots and the wishlist: how a piece you're eyeing fits the
// clothes you already own, so the wishlist puts the hardest-working buys first.

import { compatibilityReport } from "./compatibility";
import type { Garment } from "./types";

export interface WishFit {
  /** New outfits it makes with the closet. */
  unlocked: number;
  /** The owned piece it most looks like, if it's close to a duplicate. */
  lookalike?: Garment;
  verdict: "great buy" | "good addition" | "think twice" | "skip";
}

export function wishFit(item: Garment, closet: Garment[]): WishFit {
  const r = compatibilityReport(item, closet);
  return { unlocked: r.outfitsUnlocked, lookalike: r.duplicates[0]?.garment, verdict: r.verdict };
}

/** Best value first: most new outfits, then cheapest. Look-alikes sink to the bottom. */
export function rankWishlist(items: Garment[], closet: Garment[]): { item: Garment; fit: WishFit }[] {
  return items
    .map((item) => ({ item, fit: wishFit(item, closet) }))
    .sort(
      (a, b) =>
        Number(!!a.fit.lookalike) - Number(!!b.fit.lookalike) ||
        b.fit.unlocked - a.fit.unlocked ||
        (a.item.price ?? Infinity) - (b.item.price ?? Infinity),
    );
}

/** The first image in a paste or drop, if there is one. */
export function firstImage(files: Iterable<File> | ArrayLike<File> | null | undefined): File | undefined {
  if (!files) return undefined;
  return Array.from(files as ArrayLike<File>).find((f) => /^image\/(png|jpe?g|webp)$/.test(f.type));
}
