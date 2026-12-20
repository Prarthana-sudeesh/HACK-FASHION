"use client";

// Look-and-feel preferences, kept in localStorage and applied as data
// attributes on <html> so CSS can react to them.

import { useSyncExternalStore } from "react";
import { isPrintId, type PrintId } from "./prints";

export type ThemeMode = "light" | "dark" | "system";
export type Backdrop = "room" | "none" | PrintId;

export interface StudioSettings {
  theme: ThemeMode;
  backdrop: Backdrop;
  motion: boolean;
  cursor: boolean;
}

export const DEFAULT_SETTINGS: StudioSettings = { theme: "system", backdrop: "none", motion: true, cursor: true };
const KEY = "fitcheck-studio-look";
const EVENT = "fitcheck-look-change";

export function parseSettings(raw: string | null): StudioSettings {
  try {
    const v = raw ? (JSON.parse(raw) as Partial<StudioSettings>) : {};
    return {
      theme: v.theme === "light" || v.theme === "dark" || v.theme === "system" ? v.theme : DEFAULT_SETTINGS.theme,
      backdrop: v.backdrop === "room" || v.backdrop === "none" || isPrintId(v.backdrop) ? v.backdrop : DEFAULT_SETTINGS.backdrop,
      motion: typeof v.motion === "boolean" ? v.motion : DEFAULT_SETTINGS.motion,
      cursor: typeof v.cursor === "boolean" ? v.cursor : DEFAULT_SETTINGS.cursor,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

let cachedRaw: string | null | undefined;
let cached: StudioSettings = DEFAULT_SETTINGS;

function read(): StudioSettings {
  const raw = localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseSettings(raw);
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

export function useStudioSettings(): [StudioSettings, (patch: Partial<StudioSettings>) => void] {
  const settings = useSyncExternalStore(subscribe, read, () => DEFAULT_SETTINGS);
  const update = (patch: Partial<StudioSettings>) => {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch }));
    window.dispatchEvent(new Event(EVENT));
  };
  return [settings, update];
}

/** Runs before first paint (inlined in <head>) so dark mode doesn't flash. */
export const THEME_BOOT_SCRIPT = `try{var s=JSON.parse(localStorage.getItem("${KEY}")||"{}");var t=s.theme;if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}`;
