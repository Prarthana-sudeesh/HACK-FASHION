// Layered try-on planning: one Clothsy try-on per garment, each result becoming
// the next person image. Steps are cached so repeated outfits cost nothing.

import type { Garment } from "./types";

export interface StepCacheEntry {
  tryOnId: string;
  resultUrl: string | null;
  mock: boolean;
  expiresAt: string;
}

/** Small, stable string hash (FNV-1a) for cache keys. */
export function hashString(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** Cache key for "person + the first k garments". Order matters (layering). */
export function stepKey(personKey: string, garmentIds: string[], k: number): string {
  return `${personKey}|${garmentIds.slice(0, k).join(">")}`;
}

export interface TryOnPlan {
  /** Number of leading steps already in the cache. */
  cachedSteps: number;
  /** Credits this run will spend (one per uncached step; 0 in mock mode). */
  cost: number;
  totalSteps: number;
}

export function planTryOn(personKey: string, garments: Pick<Garment, "id">[], cache: Record<string, StepCacheEntry>, mock: boolean, now = Date.now()): TryOnPlan {
  const ids = garments.map((g) => g.id);
  let cachedSteps = 0;
  for (let k = 1; k <= ids.length; k++) {
    const hit = cache[stepKey(personKey, ids, k)];
    if (!hit || new Date(hit.expiresAt).getTime() <= now || hit.mock !== mock) break;
    cachedSteps = k;
  }
  return { cachedSteps, totalSteps: ids.length, cost: mock ? 0 : ids.length - cachedSteps };
}

/** Clothsy result URLs live 24 h; expire our cache a little earlier. */
export const CACHE_TTL_MS = 23 * 3_600_000;
