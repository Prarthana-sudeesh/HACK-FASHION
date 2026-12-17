// Trend Radar: a provider seam plus deterministic personalised ranking.

import trendsData from "@/data/trends.json";
import { colourDistance, paletteFit } from "./colors";
import { matchPieces } from "./matching";
import type { Aesthetic, Garment, InspirationPiece, Palette, Trend } from "./types";

/** Source of trend data. Swap JsonTrendProvider for a live source later. */
export interface TrendProvider {
  readonly id: string;
  readonly label: string;
  list(): Promise<Trend[]>;
}

interface TrendFile {
  updatedAt: string;
  trends: Trend[];
}

export class JsonTrendProvider implements TrendProvider {
  readonly id = "curated-json";
  readonly label = "Curated by the FitCheck Studio team (editorial)";
  async list(): Promise<Trend[]> {
    return (trendsData as TrendFile).trends;
  }
}

export const trendsUpdatedAt = (trendsData as TrendFile).updatedAt;
export const curatedTrends = (): Trend[] => (trendsData as TrendFile).trends;

export interface RankedTrend {
  trend: Trend;
  /** 0..100 */
  fit: number;
  reasons: string[];
  ownedPieces: number;
}

const STAGE_BONUS: Record<Trend["stage"], number> = { emerging: 0.08, rising: 0.1, mainstream: 0.04, fading: -0.1 };

export function trendPieces(trend: Trend): InspirationPiece[] {
  return trend.keyGarments.map((k, i) => {
    const colour = trend.colors[i % Math.max(1, trend.colors.length)] ?? { hex: "#808080", name: "grey" };
    return {
      category: k.category,
      description: k.description,
      colorHex: colour.hex,
      colorName: colour.name,
      pattern: "solid",
      silhouette: k.description,
      styles: [trend.aesthetic],
    };
  });
}

/** Rank trends by fit with the user's closet, style preferences and palette. */
export function rankTrends(trends: Trend[], closet: Garment[], prefs: { aesthetics: Aesthetic[]; palette?: Palette }): RankedTrend[] {
  return trends
    .map((trend) => {
      const reasons: string[] = [];
      const style = prefs.aesthetics.includes(trend.aesthetic) ? 1 : closet.some((g) => g.styles.includes(trend.aesthetic)) ? 0.5 : 0;
      if (style === 1) reasons.push(`matches your ${trend.aesthetic} style`);
      else if (style === 0.5) reasons.push(`you own ${trend.aesthetic} pieces`);

      const matches = matchPieces(trendPieces(trend), closet);
      const owned = matches.filter((m) => m.matched).length;
      const coverage = trend.keyGarments.length ? owned / trend.keyGarments.length : 0;
      if (owned) reasons.push(`you already own ${owned} of ${trend.keyGarments.length} key pieces`);

      const colourOwned = trend.colors.filter((c) => closet.some((g) => colourDistance(g.colorHex, c.hex) < 20)).length;
      const colourScore = trend.colors.length ? colourOwned / trend.colors.length : 0;
      let paletteScore = 0.5;
      if (prefs.palette && trend.colors.length) {
        paletteScore = trend.colors.reduce((a, c) => a + paletteFit(c.hex, prefs.palette as Palette).score, 0) / trend.colors.length;
        if (paletteScore >= 0.65) reasons.push(`its colours suit ${prefs.palette.name}`);
      }
      if (trend.longevity === "lasting") reasons.push("expected to last (editorial estimate)");

      const raw = 0.3 * style + 0.35 * coverage + 0.15 * colourScore + 0.2 * paletteScore + STAGE_BONUS[trend.stage] + (trend.longevity === "lasting" ? 0.05 : 0);
      return { trend, fit: Math.round(Math.max(0, Math.min(1, raw)) * 100), reasons, ownedPieces: owned };
    })
    .sort((a, b) => b.fit - a.fit || a.trend.name.localeCompare(b.trend.name));
}

/** The most relevant trends the user hasn't been alerted about yet (top `limit`). */
export function newAlerts(ranked: RankedTrend[], seen: string[], minFit = 55, limit = 5): RankedTrend[] {
  return ranked.filter((r) => r.fit >= minFit && r.trend.stage !== "fading" && !seen.includes(r.trend.id)).slice(0, limit);
}
