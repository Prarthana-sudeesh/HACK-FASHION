"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { sampleCloset } from "@/data/sampleCloset";
import { bumpImpact } from "@/lib/impact";
import { isForgotten } from "@/lib/wardrobe";
import { paletteById } from "@/data/palettes";
import { api, type Status } from "@/lib/api";
import { type AppState, type CachedStep, type SavedInspiration, clearAll, loadState, write } from "@/lib/db";
import { DEFAULT_PROFILE } from "@/lib/migrate";
import type { SavedEvent } from "@/lib/events";
import type { Garment, LookbookEntry, Palette, StyleProfile } from "@/lib/types";

interface StoreValue extends AppState {
  ready: boolean;
  status: Status | null;
  palette?: Palette;
  addGarment: (g: Garment) => Promise<void>;
  updateGarment: (g: Garment) => Promise<void>;
  removeGarment: (id: string) => Promise<void>;
  logWear: (ids: string[]) => Promise<void>;
  setProfile: (p: Partial<StyleProfile>) => Promise<void>;
  addLookbook: (e: LookbookEntry) => Promise<void>;
  removeLookbook: (id: string) => Promise<void>;
  saveInspiration: (s: SavedInspiration) => Promise<void>;
  markTrendsSeen: (ids: string[]) => Promise<void>;
  putCache: (key: string, entry: CachedStep) => Promise<void>;
  saveEvent: (e: SavedEvent) => Promise<void>;
  removeEvent: (id: string) => Promise<void>;
  addWish: (g: Garment) => Promise<void>;
  removeWish: (id: string) => Promise<void>;
  loadSamples: () => Promise<void>;
  removeSamples: () => Promise<void>;
  resetAll: () => Promise<void>;
  refreshStatus: () => Promise<void>;
}

const Ctx = createContext<StoreValue | null>(null);

const EMPTY: AppState = { closet: [], profile: DEFAULT_PROFILE, lookbook: [], inspirations: [], seenTrends: [], tryonCache: {}, seeded: false, events: [], wishlist: [] };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(EMPTY);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      setStatus(await api.status());
    } catch {
      setStatus(null);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const loaded = await loadState();
      // First visit: load the sample closet so every module demos immediately.
      if (!loaded.seeded && loaded.closet.length === 0) {
        loaded.closet = sampleCloset();
        loaded.seeded = true;
        await write("closet", loaded.closet);
        await write("seeded", true);
      }
      if (alive) {
        setState(loaded);
        setReady(true);
      }
    })();
    void refreshStatus();
    return () => {
      alive = false;
    };
  }, [refreshStatus]);

  const update = useCallback(<K extends keyof AppState>(key: K, fn: (v: AppState[K]) => AppState[K]) => {
    return new Promise<void>((resolve) => {
      setState((s) => {
        const next = fn(s[key]);
        void write(key as Parameters<typeof write>[0], next).then(resolve);
        return { ...s, [key]: next };
      });
    });
  }, []);

  const value = useMemo<StoreValue>(
    () => ({
      ...state,
      ready,
      status,
      palette: paletteById(state.profile.paletteId),
      addGarment: (g) => update("closet", (c) => [g, ...c]),
      updateGarment: (g) => update("closet", (c) => c.map((x) => (x.id === g.id ? g : x))),
      removeGarment: (id) => update("closet", (c) => c.filter((x) => x.id !== id)),
      logWear: (ids) => {
        const revived = state.closet.filter((g) => ids.includes(g.id) && isForgotten(g, new Date())).length;
        if (revived) bumpImpact({ rewears: revived });
        const now = new Date().toISOString();
        return update("closet", (c) => c.map((x) => (ids.includes(x.id) ? { ...x, wears: x.wears + 1, lastWorn: now } : x)));
      },
      setProfile: (p) => update("profile", (old) => ({ ...old, ...p })),
      addLookbook: (e) => update("lookbook", (l) => [e, ...l].slice(0, 60)),
      removeLookbook: (id) => update("lookbook", (l) => l.filter((x) => x.id !== id)),
      saveInspiration: (s) => update("inspirations", (l) => [s, ...l.filter((x) => x.id !== s.id)].slice(0, 20)),
      markTrendsSeen: (ids) => update("seenTrends", (l) => [...new Set([...l, ...ids])]),
      putCache: (key, entry) => update("tryonCache", (c) => ({ ...c, [key]: entry })),
      saveEvent: (e) => update("events", (l) => [e, ...l.filter((x) => x.id !== e.id)].slice(0, 50)),
      removeEvent: (id) => update("events", (l) => l.filter((x) => x.id !== id)),
      addWish: (g) => update("wishlist", (l) => [g, ...l.filter((x) => x.id !== g.id)].slice(0, 60)),
      removeWish: (id) => update("wishlist", (l) => l.filter((x) => x.id !== id)),
      loadSamples: () => update("closet", (c) => [...c.filter((g) => !g.sample), ...sampleCloset()]),
      removeSamples: () => update("closet", (c) => c.filter((g) => !g.sample)),
      resetAll: async () => {
        await clearAll();
        const fresh = { ...EMPTY, closet: sampleCloset(), seeded: true };
        await write("closet", fresh.closet);
        await write("seeded", true);
        setState(fresh);
      },
      refreshStatus,
    }),
    [state, ready, status, update, refreshStatus],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside StoreProvider");
  return v;
}
