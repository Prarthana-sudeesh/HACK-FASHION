import { describe, expect, it } from "vitest";
import { ANCHORS, CO2E_PER_KG, SOURCES, TYPICAL_MASS_KG, WATER_PER_KG_COTTON, newGarmentFootprint, relatable, thriftSavings } from "@/lib/sustainability";

describe("sustainability maths", () => {
  it("derives per-kg rates from the cited anchors", () => {
    expect(WATER_PER_KG_COTTON).toBeCloseTo(13500);
    expect(CO2E_PER_KG).toBeCloseTo(33.4 / 0.6);
    expect(SOURCES.map((s) => s.id)).toEqual(["wwf-tshirt", "levis-lca"]);
  });

  it("reproduces the jeans anchor exactly for a typical pair", () => {
    const f = newGarmentFootprint("bottom");
    expect(TYPICAL_MASS_KG.bottom).toBe(ANCHORS.jeans.massKg);
    expect(f.waterL).toBeCloseTo(ANCHORS.jeans.waterL);
    expect(f.co2eKg).toBeCloseTo(ANCHORS.jeans.co2eKg);
  });

  it("scales a top by weight from the T-shirt anchor", () => {
    expect(newGarmentFootprint("top").waterL).toBeCloseTo(13500 * 0.25);
  });

  it("sums items and applies the displacement rate", () => {
    const full = thriftSavings(["bottom", "top"]);
    const half = thriftSavings(["bottom", "top"], 0.5);
    expect(full.items).toBe(2);
    expect(full.waterL).toBe(Math.round(3781 + 3375));
    expect(half.waterL).toBe(Math.round((3781 + 3375) / 2));
    expect(half.co2eKg).toBeCloseTo(full.co2eKg / 2, 0);
    expect(thriftSavings([]).waterL).toBe(0);
  });

  it("clamps displacement to 0..1", () => {
    expect(thriftSavings(["top"], 5).waterL).toBe(thriftSavings(["top"], 1).waterL);
    expect(thriftSavings(["top"], -1).waterL).toBe(0);
  });

  it("states its comparison assumptions", () => {
    const r = relatable({ waterL: 400, co2eKg: 1.7 });
    expect(r[0]).toMatch(/10 five-minute showers/);
    expect(r[1]).toMatch(/10 km/);
  });
});
