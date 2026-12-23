import { describe, expect, it } from "vitest";
import { cascadeTiming } from "@/lib/cascade";

describe("cascadeTiming", () => {
  it("gets quicker each turn, down to a floor", () => {
    const runs = [1, 2, 3, 4, 5, 6, 20].map(cascadeTiming);
    for (let i = 1; i < runs.length; i++) expect(runs[i].total).toBeLessThanOrEqual(runs[i - 1].total);
    expect(runs[0].total).toBeLessThan(2150);
    expect(runs.at(-1)!.speed).toBe(0.5);
  });

  it("swaps the scene while the cards cover it", () => {
    for (const run of [1, 3, 8]) {
      const t = cascadeTiming(run);
      expect(t.swap).toBeGreaterThan(0);
      expect(t.swap).toBeLessThan(t.total * 0.58);
      expect(t.end).toBeGreaterThan(t.total);
    }
  });
});
