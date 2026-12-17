// Sustainability estimates for buying second-hand instead of new.
// Every number here is an assumption with a named source, shown in the UI
// "How we calculated this" panel. These are estimates, not measurements.

import type { Category } from "./types";

export interface Source {
  id: string;
  title: string;
  url: string;
  figure: string;
}

export const SOURCES: Source[] = [
  {
    id: "wwf-tshirt",
    title: "WWF: The impact of a cotton T-shirt (2013)",
    url: "https://www.worldwildlife.org/stories/the-impact-of-a-cotton-t-shirt",
    figure: "About 2,700 litres of water to make one cotton T-shirt.",
  },
  {
    id: "levis-lca",
    title: "Levi Strauss & Co.: The Life Cycle of a Jean (2015 LCA)",
    url: "https://www.levistrauss.com/wp-content/uploads/2015/03/Full-LCA-Results-Deck-FINAL.pdf",
    figure: "About 3,781 litres of water and 33.4 kg CO₂e over the full life of one pair of 501® jeans.",
  },
];

/** Anchor figures from the sources above. */
export const ANCHORS = {
  tshirt: { waterL: 2700, massKg: 0.2 },
  jeans: { waterL: 3781, co2eKg: 33.4, massKg: 0.6 },
} as const;

/** Typical garment weight per category: our assumption, used to scale the anchors. */
export const TYPICAL_MASS_KG: Record<Category, number> = {
  top: 0.25,
  bottom: 0.6,
  dress: 0.35,
  outerwear: 1.0,
  shoes: 0.8,
  accessory: 0.15,
};

export const WATER_PER_KG_COTTON = ANCHORS.tshirt.waterL / ANCHORS.tshirt.massKg; // 13,500 L/kg
export const WATER_PER_KG_DENIM = ANCHORS.jeans.waterL / ANCHORS.jeans.massKg; // ~6,302 L/kg
export const CO2E_PER_KG = ANCHORS.jeans.co2eKg / ANCHORS.jeans.massKg; // ~55.7 kg/kg

export interface Footprint {
  waterL: number;
  co2eKg: number;
  basis: string;
}

/** Estimated footprint of making one new garment of this category. */
export function newGarmentFootprint(category: Category): Footprint {
  const mass = TYPICAL_MASS_KG[category];
  const waterPerKg = category === "bottom" ? WATER_PER_KG_DENIM : WATER_PER_KG_COTTON;
  return {
    waterL: mass * waterPerKg,
    co2eKg: mass * CO2E_PER_KG,
    basis:
      category === "bottom"
        ? `Levi's jeans LCA scaled to ${mass} kg`
        : `WWF T-shirt water and Levi's CO₂e per kg, scaled to a typical ${mass} kg ${category}`,
  };
}

/**
 * Savings from buying second-hand. `displacement` is the share of second-hand
 * purchases that really replace a new purchase (1 = every one does: an upper bound).
 */
export function thriftSavings(categories: Category[], displacement = 1): Footprint & { items: number } {
  const d = Math.max(0, Math.min(1, displacement));
  let waterL = 0;
  let co2eKg = 0;
  for (const c of categories) {
    const f = newGarmentFootprint(c);
    waterL += f.waterL * d;
    co2eKg += f.co2eKg * d;
  }
  return {
    items: categories.length,
    waterL: Math.round(waterL),
    co2eKg: Math.round(co2eKg * 10) / 10,
    basis: `${categories.length} item(s) × footprint of a new equivalent × ${Math.round(d * 100)}% displacement`,
  };
}

/** Relatable comparisons, using the same transparent constants. */
export function relatable(f: { waterL: number; co2eKg: number }): string[] {
  // A 5-minute shower at ~8 L/min (assumption) and ~0.17 kg CO₂e per km in an average petrol car (assumption).
  return [
    `≈ ${Math.round(f.waterL / 40)} five-minute showers (assuming 8 L/min)`,
    `≈ ${Math.round(f.co2eKg / 0.17)} km in an average petrol car (assuming 0.17 kg CO₂e/km)`,
  ];
}
