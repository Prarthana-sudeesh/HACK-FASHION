import { describe, expect, it } from "vitest";
import trendsFile from "@/data/trends.json";
import { paletteById } from "@/data/palettes";
import { sampleCloset } from "@/data/sampleCloset";
import { JsonTrendProvider, curatedTrends, newAlerts, rankTrends, trendPieces } from "@/lib/trends";
import { AESTHETICS, CATEGORIES, TREND_STAGES, type Trend } from "@/lib/types";

const trend = (t: Partial<Trend> & Pick<Trend, "id">): Trend => ({
  name: t.id,
  description: "",
  stage: "rising",
  longevity: "lasting",
  keyGarments: [],
  colors: [],
  aesthetic: "classic",
  sources: [],
  updatedAt: "2026-12-15",
  ...t,
});

describe("curated trend data", () => {
  it("has 20–30 well-formed trends with sources", async () => {
    const list = await new JsonTrendProvider().list();
    expect(list.length).toBeGreaterThanOrEqual(20);
    expect(list.length).toBeLessThanOrEqual(30);
    expect(trendsFile.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const t of list) {
      expect(TREND_STAGES).toContain(t.stage);
      expect(["microtrend", "lasting"]).toContain(t.longevity);
      expect(AESTHETICS).toContain(t.aesthetic);
      expect(t.sources.length).toBeGreaterThan(0);
      for (const s of t.sources) expect(s.url).toMatch(/^https:\/\//);
      for (const k of t.keyGarments) expect(CATEGORIES).toContain(k.category);
    }
    expect(new Set(list.map((t) => t.id)).size).toBe(list.length);
  });
});

describe("rankTrends", () => {
  const closet = sampleCloset(new Date("2026-12-01"));

  it("ranks a trend matching the user's style and closet above one that doesn't", () => {
    const owned = trend({ id: "owned", aesthetic: "old-money", keyGarments: [{ category: "outerwear", description: "camel coat" }], colors: [{ hex: "#c19a6b", name: "camel" }] });
    const foreign = trend({ id: "foreign", aesthetic: "gorpcore", keyGarments: [{ category: "shoes", description: "trail shoes" }], colors: [{ hex: "#e8772e", name: "orange" }] });
    const ranked = rankTrends([foreign, owned], closet, { aesthetics: ["old-money"] });
    expect(ranked[0].trend.id).toBe("owned");
    expect(ranked[0].ownedPieces).toBe(1);
    expect(ranked[0].reasons.join(" ")).toMatch(/old-money/);
  });

  it("penalises fading trends", () => {
    const a = trend({ id: "a", stage: "rising" });
    const b = trend({ id: "b", stage: "fading" });
    const [first] = rankTrends([b, a], closet, { aesthetics: [] });
    expect(first.trend.id).toBe("a");
  });

  it("uses the palette when one is set", () => {
    const t = trend({ id: "rust", colors: [{ hex: "#b5532a", name: "rust" }] });
    const autumn = rankTrends([t], closet, { aesthetics: [], palette: paletteById("autumn") })[0];
    const summer = rankTrends([t], closet, { aesthetics: [], palette: paletteById("summer") })[0];
    expect(autumn.fit).toBeGreaterThan(summer.fit);
  });

  it("alerts only on relevant, unseen, non-fading trends", () => {
    const ranked = rankTrends(curatedTrends(), closet, { aesthetics: ["classic", "old-money"] });
    const alerts = newAlerts(ranked, []);
    expect(alerts.length).toBeGreaterThan(0);
    expect(alerts.every((a) => a.trend.stage !== "fading" && a.fit >= 55)).toBe(true);
    expect(alerts.length).toBeLessThanOrEqual(5);
    const seen = alerts.map((a) => a.trend.id);
    expect(newAlerts(ranked, seen).some((a) => seen.includes(a.trend.id))).toBe(false);
  });

  it("turns key garments into matchable pieces", () => {
    const pieces = trendPieces(curatedTrends()[0]);
    expect(pieces.length).toBe(curatedTrends()[0].keyGarments.length);
  });
});
