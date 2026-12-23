"use client";

import { useMemo } from "react";
import { useImpact } from "@/lib/impact";
import { impactSummary } from "@/lib/wardrobe";
import { useStore } from "./Store";

/** Four numbers that show the closet working harder. */
export function ImpactStrip({ compact = false }: { compact?: boolean }) {
  const { closet, lookbook, profile } = useStore();
  const counters = useImpact();
  const s = useMemo(() => impactSummary(closet, lookbook.length, counters), [closet, lookbook.length, counters]);
  const cur = profile.currency || "£";
  const items = [
    { n: String(s.outfitsCreated), label: "outfits styled" },
    { n: String(s.forgottenWornAgain), label: "forgotten pieces worn again" },
    { n: s.costPerWear === null ? "–" : `${cur}${s.costPerWear.toFixed(2)}`, label: "average cost per wear" },
    { n: `${cur}${s.moneySaved}`, label: "not spent on buys you skipped" },
  ];
  return (
    <section className={`impact ${compact ? "impact-compact" : ""}`} aria-label="Your impact">
      {items.map((i) => (
        <div key={i.label} className="impact-item">
          <strong>{i.n}</strong>
          <span>{i.label}</span>
        </div>
      ))}
      {!compact && <p className="impact-note">Your closet already makes {s.closetOutfits} outfits.</p>}
    </section>
  );
}
