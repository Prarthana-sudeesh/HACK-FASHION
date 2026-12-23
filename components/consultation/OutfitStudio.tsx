"use client";

// Mix an outfit from your own palette and watch it dress the figure.

import { useState } from "react";
import { outfitHarmony } from "@/lib/colors";
import type { Season, Shade } from "@/lib/consultation/seasons";

type Slot = "layer" | "top" | "bottom" | "shoes";
const SLOTS: { id: Slot; label: string }[] = [
  { id: "top", label: "Top" }, { id: "bottom", label: "Bottom" }, { id: "layer", label: "Jacket" }, { id: "shoes", label: "Shoes" },
];

export function OutfitStudio({ season }: { season: Season }) {
  const pool = [...season.best, ...season.neutrals];
  const [look, setLook] = useState<Record<Slot, Shade>>({ top: season.best[0], bottom: season.neutrals[2], layer: season.neutrals[1], shoes: season.neutrals[4] });
  const [slot, setSlot] = useState<Slot>("top");
  const [saved, setSaved] = useState<Record<Slot, Shade>[]>([]);
  const mix = outfitHarmony(SLOTS.map((s) => look[s.id].hex));

  function surprise() {
    const pick = (xs: Shade[]) => xs[Math.floor(Math.random() * xs.length)];
    setLook({ top: pick(season.best), bottom: pick(season.neutrals), layer: pick(season.neutrals), shoes: pick(season.neutrals) });
  }

  return (
    <div className="pc-mixer">
      <svg className="pc-figure" viewBox="0 0 200 360" role="img" aria-label={SLOTS.map((s) => `${look[s.id].name} ${s.label.toLowerCase()}`).join(", ")}>
        <circle cx="100" cy="40" r="24" fill="#e4d3bd" />
        <path d="M76 40c0-36 48-36 48 0-12-6-20-14-24-20-6 10-14 16-24 20Z" fill="#8b7460" />
        <path d="M72 74h56l10 92H62Z" fill={look.top.hex} />
        <path d="M66 164h68l8 150h-30l-12-112-12 112H58Z" fill={look.bottom.hex} />
        <path d="M72 74 46 96 34 190l18 4 16-70-6 68h26l-4-118ZM128 74l26 22 12 94-18 4-16-70 6 68h-26l4-118Z" fill={look.layer.hex} />
        <path d="M58 314h30v18H48q0-12 10-18ZM112 314h30q10 6 10 18h-40Z" fill={look.shoes.hex} />
      </svg>
      <div>
        <div className="pc-tabs" role="group" aria-label="Choose a piece">
          {SLOTS.map((s) => (
            <button key={s.id} type="button" aria-pressed={slot === s.id} onClick={() => setSlot(s.id)}>
              <span style={{ background: look[s.id].hex }} />
              {s.label}
            </button>
          ))}
        </div>
        <div className="pc-dots" role="group" aria-label={`Colour for the ${slot}`}>
          {pool.map((c) => (
            <button key={c.hex + c.name} type="button" className="pc-dot" style={{ background: c.hex }} aria-pressed={look[slot].hex === c.hex} aria-label={c.name} title={c.name} onClick={() => setLook({ ...look, [slot]: c })} />
          ))}
        </div>
        <p className="pc-lead" aria-live="polite">Harmony {Math.round(mix.score * 100)}%: {mix.reason}.</p>
        <div className="pc-actions">
          <button type="button" className="pc-btn pc-btn-quiet" onClick={surprise}>Surprise me</button>
          <button type="button" className="pc-btn pc-btn-quiet" onClick={() => setSaved((x) => [look, ...x].slice(0, 4))}>Keep this look</button>
        </div>
        {saved.length > 0 && (
          <ul className="pc-kept" aria-label="Kept looks">
            {saved.map((l, i) => (
              <li key={i}>
                <button type="button" aria-label={`Restore look ${saved.length - i}`} onClick={() => setLook(l)}>
                  {SLOTS.map((s) => <span key={s.id} style={{ background: l[s.id].hex }} />)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
