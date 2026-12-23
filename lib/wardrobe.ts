// "Wear what you already own" engine: an agentic week planner, capsule
// wardrobes, forgotten-piece nudges and impact numbers. Pure functions, so
// they're easy to test and run instantly in the browser.

import { versatility } from "./compatibility";
import { daysSinceWorn, enumerateOutfits, scoreOutfit } from "./stylist";
import type { Garment, Occasion, Palette } from "./types";

export const FORGOTTEN_DAYS = 60;
const DAY = 86_400_000;

/** Days since a piece was last worn; pieces never worn count from when they were added. */
export function idleDays(g: Garment, now: Date): number {
  const worn = daysSinceWorn(g, now);
  if (worn !== null) return worn;
  return Math.max(0, Math.floor((now.getTime() - new Date(g.createdAt).getTime()) / DAY));
}

export function isForgotten(g: Garment, now: Date, days = FORGOTTEN_DAYS): boolean {
  return g.category !== "accessory" && idleDays(g, now) >= days;
}

// ---------- Plan my week ----------

export interface DayPlanInput {
  label: string;
  occasion: Occasion;
  tempC: number;
}

export interface DayPlan extends DayPlanInput {
  garments: Garment[];
  score: number;
  /** Plain-language reasons the planner chose this outfit. */
  notes: string[];
}

const CORE = new Set(["top", "bottom", "dress"]);

/**
 * Plans one outfit per day. It scores every outfit for the day's occasion and
 * weather, then steers away from repeats: a top, bottom or dress is used at most
 * once a week (unless the closet is too small), shoes and coats may repeat.
 * Forgotten pieces get a boost so the week brings them back into rotation.
 */
export function planWeek(closet: Garment[], days: DayPlanInput[], opts: { palette?: Palette; now?: Date } = {}): DayPlan[] {
  const now = opts.now ?? new Date();
  const all = enumerateOutfits(closet);
  const usedCore = new Map<string, string>(); // garment id -> day label
  const usedOther = new Map<string, number>();
  const plans: DayPlan[] = [];
  const revived = new Set<string>();

  for (const day of days) {
    let best: { garments: Garment[]; total: number; base: number } | null = null;
    for (const combo of all) {
      const base = scoreOutfit(combo, { occasion: day.occasion, tempC: day.tempC, palette: opts.palette, now }).total;
      let total = base;
      for (const g of combo) {
        if (CORE.has(g.category) && usedCore.has(g.id)) total -= 0.6;
        else if (!CORE.has(g.category)) total -= 0.04 * (usedOther.get(g.id) ?? 0);
        if (isForgotten(g, now) && !revived.has(g.id)) total += 0.08;
      }
      if (!best || total > best.total) best = { garments: combo, total, base };
    }
    if (!best) {
      plans.push({ ...day, garments: [], score: 0, notes: ["Not enough pieces for this occasion yet."] });
      continue;
    }
    const notes: string[] = [];
    for (const g of best.garments) {
      if (isForgotten(g, now) && !revived.has(g.id)) {
        revived.add(g.id);
        notes.push(`Brings back your ${g.name.toLowerCase()} (unworn for ${idleDays(g, now)} days)`);
      }
      const prev = usedCore.get(g.id);
      if (prev) notes.push(`Repeats the ${g.name.toLowerCase()} from ${prev}`);
    }
    const coat = best.garments.find((g) => g.category === "outerwear");
    if (day.tempC < 10 && coat) notes.push(`${coat.name} for ${Math.round(day.tempC)}°C`);
    for (const g of best.garments) {
      if (CORE.has(g.category)) {
        if (!usedCore.has(g.id)) usedCore.set(g.id, day.label);
      } else usedOther.set(g.id, (usedOther.get(g.id) ?? 0) + 1);
    }
    plans.push({ ...day, garments: best.garments, score: best.base, notes });
  }
  return plans;
}

/** Default week: workdays for work, Friday night out, a relaxed weekend. */
export function defaultWeek(start: Date, tempC = 12): DayPlanInput[] {
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start.getTime() + i * DAY);
    const dow = d.getDay();
    const occasion: Occasion = dow === 0 || dow === 6 ? "casual" : "work";
    return { label: names[dow], occasion, tempC };
  });
}

// ---------- Capsule wardrobe ----------

/** Picks a balanced starter capsule from the most versatile pieces in each slot. */
export function suggestCapsule(closet: Garment[], size = 10): Garment[] {
  const score = versatility(closet);
  const ranked = closet.filter((g) => g.category !== "accessory").sort((a, b) => (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0));
  const quota: Record<string, number> = { top: 3, bottom: 2, dress: 1, shoes: 2, outerwear: 2 };
  const picked: Garment[] = [];
  for (const [cat, n] of Object.entries(quota)) picked.push(...ranked.filter((g) => g.category === cat).slice(0, n));
  for (const g of ranked) {
    if (picked.length >= size) break;
    if (!picked.includes(g)) picked.push(g);
  }
  return picked.slice(0, size);
}

/** Outfits ordered so neighbours differ: one per base (dress or top + bottom) in turn. */
export function capsuleOutfits(pieces: Garment[]): Garment[][] {
  const groups = new Map<string, Garment[][]>();
  for (const o of enumerateOutfits(pieces)) {
    const key = o.filter((g) => CORE.has(g.category)).map((g) => g.id).join();
    groups.set(key, [...(groups.get(key) ?? []), o]);
  }
  const lists = [...groups.values()];
  const out: Garment[][] = [];
  for (let i = 0; out.length < lists.reduce((a, l) => a + l.length, 0); i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

// ---------- Forgotten pieces ----------

export interface Nudge {
  garment: Garment;
  idle: number;
  outfits: Garment[][];
}

/** The longest-idle pieces, each with up to three ways to wear it now. */
export function forgottenNudges(closet: Garment[], opts: { now?: Date; occasion?: Occasion; tempC?: number; max?: number } = {}): Nudge[] {
  const now = opts.now ?? new Date();
  return closet
    .filter((g) => isForgotten(g, now) && g.category !== "shoes")
    .sort((a, b) => idleDays(b, now) - idleDays(a, now))
    .map((g) => {
      const outfits = enumerateOutfits(closet, { mustInclude: g.id, limit: 400 })
        .map((o) => ({ o, s: scoreOutfit(o, { occasion: opts.occasion ?? g.occasions[0] ?? "casual", tempC: opts.tempC ?? 12, now }).total }))
        .sort((a, b) => b.s - a.s);
      const seen = new Set<string>();
      const picks: Garment[][] = [];
      for (const { o } of outfits) {
        const key = o.filter((x) => x.id !== g.id && CORE.has(x.category)).map((x) => x.id).join();
        if (seen.has(key)) continue;
        seen.add(key);
        picks.push(o);
        if (picks.length >= 3) break;
      }
      return { garment: g, idle: idleDays(g, now), outfits: picks };
    })
    .filter((n) => n.outfits.length > 0)
    .slice(0, opts.max ?? 3);
}

// ---------- Impact ----------

export interface ImpactCounters {
  outfitsPlanned: number;
  rewears: number;
  skippedSpend: number;
  skippedCount: number;
}

export const EMPTY_IMPACT: ImpactCounters = { outfitsPlanned: 0, rewears: 0, skippedSpend: 0, skippedCount: 0 };

export interface ImpactSummary {
  outfitsCreated: number;
  forgottenWornAgain: number;
  costPerWear: number | null;
  moneySaved: number;
  closetOutfits: number;
}

export function impactSummary(closet: Garment[], lookbookCount: number, c: ImpactCounters): ImpactSummary {
  const priced = closet.filter((g) => (g.price ?? 0) > 0 && g.wears > 0);
  const spend = priced.reduce((a, g) => a + (g.price ?? 0), 0);
  const wears = priced.reduce((a, g) => a + g.wears, 0);
  return {
    outfitsCreated: lookbookCount + c.outfitsPlanned,
    forgottenWornAgain: c.rewears,
    costPerWear: wears > 0 ? Math.round((spend / wears) * 100) / 100 : null,
    moneySaved: Math.round(c.skippedSpend),
    closetOutfits: enumerateOutfits(closet, { limit: 5000 }).length,
  };
}
