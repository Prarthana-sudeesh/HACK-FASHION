"use client";

// Impact counters kept on this device: outfits planned, forgotten pieces worn
// again and money not spent. They feed the impact strip.

import { useSyncExternalStore } from "react";
import { EMPTY_IMPACT, type ImpactCounters } from "./wardrobe";

const KEY = "fitcheck-impact";
const EVENT = "fitcheck-impact-change";

let cachedRaw: string | null | undefined;
let cached: ImpactCounters = EMPTY_IMPACT;

function read(): ImpactCounters {
  const raw = localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cached = { ...EMPTY_IMPACT, ...(raw ? (JSON.parse(raw) as Partial<ImpactCounters>) : {}) };
    } catch {
      cached = EMPTY_IMPACT;
    }
  }
  return cached;
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useImpact(): ImpactCounters {
  return useSyncExternalStore(subscribe, read, () => EMPTY_IMPACT);
}

export function bumpImpact(patch: Partial<ImpactCounters>) {
  const cur = read();
  const next: ImpactCounters = {
    outfitsPlanned: cur.outfitsPlanned + (patch.outfitsPlanned ?? 0),
    rewears: cur.rewears + (patch.rewears ?? 0),
    skippedSpend: cur.skippedSpend + (patch.skippedSpend ?? 0),
    skippedCount: cur.skippedCount + (patch.skippedCount ?? 0),
  };
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}
