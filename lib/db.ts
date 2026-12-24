"use client";
// On-device storage with idb-keyval. Photos never leave the device except when
// the user runs an AI analysis or a try-on.

import { createStore, get, set, del } from "idb-keyval";
import { DEFAULT_PROFILE, SCHEMA_VERSION, migrateCloset, migrateProfile } from "./migrate";
import type { SavedEvent } from "./events";
import type { Garment, InspirationBreakdown, LookbookEntry, StyleProfile } from "./types";

const store = typeof indexedDB !== "undefined" ? createStore("fitcheck-studio", "kv") : undefined;

const K = {
  schema: "schemaVersion",
  closet: "closet",
  profile: "profile",
  lookbook: "lookbook",
  inspirations: "inspirations",
  seenTrends: "seenTrends",
  tryonCache: "tryonCache",
  seeded: "seeded",
  events: "events",
  wishlist: "wishlist",
} as const;

export interface SavedInspiration {
  id: string;
  /** Small thumbnail; stays on this device only. */
  thumb: string;
  breakdown: InspirationBreakdown;
  createdAt: string;
}

export interface CachedStep {
  tryOnId: string;
  resultUrl: string | null;
  mock: boolean;
  expiresAt: string;
}

export interface AppState {
  closet: Garment[];
  profile: StyleProfile;
  lookbook: LookbookEntry[];
  inspirations: SavedInspiration[];
  seenTrends: string[];
  tryonCache: Record<string, CachedStep>;
  seeded: boolean;
  events: SavedEvent[];
  /** Pieces saved from shop screenshots, not owned yet. */
  wishlist: Garment[];
}

async function read<T>(key: string, fallback: T): Promise<T> {
  if (!store) return fallback;
  const v = await get<T>(key, store);
  return v === undefined ? fallback : v;
}

export async function write<T>(key: keyof typeof K, value: T): Promise<void> {
  if (!store) return;
  await set(K[key], value, store);
}

/** Load everything, running migrations for older data first. */
export async function loadState(): Promise<AppState> {
  const version = await read<number>(K.schema, 1);
  let closet = await read<unknown>(K.closet, []);
  let profile = await read<unknown>(K.profile, DEFAULT_PROFILE);
  if (version < SCHEMA_VERSION) {
    closet = migrateCloset(closet);
    profile = migrateProfile(profile);
    if (store) {
      await set(K.closet, closet, store);
      await set(K.profile, profile, store);
      await set(K.schema, SCHEMA_VERSION, store);
    }
  }
  const now = Date.now();
  const cache = await read<Record<string, CachedStep>>(K.tryonCache, {});
  const freshCache = Object.fromEntries(Object.entries(cache).filter(([, v]) => new Date(v.expiresAt).getTime() > now));
  return {
    closet: migrateCloset(closet),
    profile: migrateProfile(profile),
    lookbook: await read<LookbookEntry[]>(K.lookbook, []),
    inspirations: await read<SavedInspiration[]>(K.inspirations, []),
    seenTrends: await read<string[]>(K.seenTrends, []),
    tryonCache: freshCache,
    seeded: await read<boolean>(K.seeded, false),
    events: await read<SavedEvent[]>(K.events, []),
    wishlist: await read<Garment[]>(K.wishlist, []),
  };
}

export async function clearAll(): Promise<void> {
  if (!store) return;
  await Promise.all(Object.values(K).map((k) => del(k, store)));
}
