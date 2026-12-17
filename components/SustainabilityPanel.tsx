"use client";

import { useState } from "react";
import { ANCHORS, CO2E_PER_KG, SOURCES, TYPICAL_MASS_KG, WATER_PER_KG_COTTON, WATER_PER_KG_DENIM, relatable, thriftSavings } from "@/lib/sustainability";
import type { Category } from "@/lib/types";

const fmt = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: 1 });

/** Estimated savings from buying second-hand, with the full working shown. */
export function SustainabilityPanel({ categories, title = "If you buy these second-hand" }: { categories: Category[]; title?: string }) {
  const [displacement, setDisplacement] = useState(1);
  const s = thriftSavings(categories, displacement);
  if (categories.length === 0) return null;
  return (
    <div className="sustain">
      <p className="kicker">Estimate</p>
      <h3>{title}</h3>
      <div className="stats">
        <div className="stat">
          <span className="stat-num">~{fmt(s.waterL)} L</span>
          <span className="stat-label">water not used</span>
        </div>
        <div className="stat">
          <span className="stat-num">~{fmt(s.co2eKg)} kg</span>
          <span className="stat-label">CO₂e avoided</span>
        </div>
      </div>
      <ul className="muted small">
        {relatable(s).map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <label className="small row">
        <span>Share of second-hand buys that replace a new one:</span>
        <select value={displacement} onChange={(e) => setDisplacement(Number(e.target.value))} aria-label="Displacement rate">
          <option value={1}>100% (upper bound)</option>
          <option value={0.5}>50%</option>
          <option value={0.25}>25%</option>
        </select>
      </label>
      <details className="how">
        <summary>How we calculated this</summary>
        <ol className="small">
          <li>
            Water for a new cotton top: {fmt(ANCHORS.tshirt.waterL)} L per T-shirt (WWF), assumed {ANCHORS.tshirt.massKg} kg, so ≈ {fmt(WATER_PER_KG_COTTON)} L/kg.
          </li>
          <li>
            Jeans: {fmt(ANCHORS.jeans.waterL)} L water and {ANCHORS.jeans.co2eKg} kg CO₂e per pair over their life (Levi&apos;s LCA), assumed {ANCHORS.jeans.massKg} kg, so ≈{" "}
            {fmt(WATER_PER_KG_DENIM)} L/kg and ≈ {fmt(CO2E_PER_KG)} kg CO₂e/kg. We use this CO₂e rate for every category.
          </li>
          <li>
            Typical weights (our assumption):{" "}
            {Object.entries(TYPICAL_MASS_KG)
              .map(([c, m]) => `${c} ${m} kg`)
              .join(", ")}
            .
          </li>
          <li>Savings = footprint of a new equivalent × the share of second-hand buys that really replace a new purchase. Shipping and laundering are not included.</li>
          <li>Real footprints vary a lot by fibre, factory and how long you keep the garment. Treat these as rough estimates.</li>
        </ol>
        <p className="small">Sources:</p>
        <ul className="small">
          {SOURCES.map((src) => (
            <li key={src.id}>
              <a href={src.url} target="_blank" rel="noopener noreferrer">
                {src.title}
              </a>
              : {src.figure}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
