import { describe, expect, it } from "vitest";
import { sampleCloset } from "@/data/sampleCloset";
import { capsuleOutfits, defaultWeek, forgottenNudges, idleDays, impactSummary, isForgotten, planWeek, suggestCapsule, EMPTY_IMPACT } from "@/lib/wardrobe";

const now = new Date("2026-12-23T12:00:00Z");
const closet = sampleCloset(now);

describe("planWeek", () => {
  const week = planWeek(closet, defaultWeek(now, 8), { now });
  it("plans seven days", () => {
    expect(week).toHaveLength(7);
    for (const d of week) expect(d.garments.length).toBeGreaterThan(0);
  });
  it("avoids repeating core pieces while it can", () => {
    const core = week.flatMap((d) => d.garments.filter((g) => ["top", "bottom", "dress"].includes(g.category)).map((g) => g.id));
    const coreCount = closet.filter((g) => ["top", "bottom", "dress"].includes(g.category)).length;
    expect(new Set(core).size).toBeGreaterThanOrEqual(Math.min(core.length, coreCount) - 4);
  });
  it("explains itself", () => {
    expect(week.some((d) => d.notes.length > 0)).toBe(true);
  });
});

describe("forgotten pieces", () => {
  it("counts never-worn pieces from when they were added", () => {
    const g = { ...closet[0], lastWorn: undefined, createdAt: new Date(now.getTime() - 90 * 86_400_000).toISOString() };
    expect(idleDays(g, now)).toBe(90);
    expect(isForgotten(g, now)).toBe(true);
  });
  it("suggests up to three outfits for each nudge", () => {
    const nudges = forgottenNudges(closet, { now });
    for (const n of nudges) {
      expect(n.outfits.length).toBeGreaterThan(0);
      expect(n.outfits.length).toBeLessThanOrEqual(3);
      for (const o of n.outfits) expect(o.some((g) => g.id === n.garment.id)).toBe(true);
    }
  });
});

describe("capsule", () => {
  it("suggests a capsule that makes outfits", () => {
    const cap = suggestCapsule(closet, 10);
    expect(cap.length).toBeLessThanOrEqual(10);
    expect(capsuleOutfits(cap).length).toBeGreaterThan(0);
  });
});

describe("impact", () => {
  it("adds planned outfits to saved looks", () => {
    const s = impactSummary(closet, 2, { ...EMPTY_IMPACT, outfitsPlanned: 5, skippedSpend: 45.4 });
    expect(s.outfitsCreated).toBe(7);
    expect(s.moneySaved).toBe(45);
    expect(s.closetOutfits).toBeGreaterThan(0);
  });
});
