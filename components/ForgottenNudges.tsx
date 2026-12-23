"use client";

import { useMemo, useState } from "react";
import { bumpImpact } from "@/lib/impact";
import { forgottenNudges } from "@/lib/wardrobe";
import type { Garment } from "@/lib/types";
import { useStore } from "./Store";
import { TryOnPanel } from "./TryOnPanel";
import { GarmentThumb, OutfitStrip } from "./ui";

/** "You haven't worn this in a while: here are three ways to wear it." */
export function ForgottenNudges({ max = 3 }: { max?: number }) {
  const { closet, logWear } = useStore();
  const nudges = useMemo(() => forgottenNudges(closet, { max }), [closet, max]);
  const [open, setOpen] = useState<{ id: string; i: number; outfit: Garment[] } | null>(null);
  const [worn, setWorn] = useState<string[]>([]);
  if (!nudges.length && !open) return null;
  const chosen: Garment[] | null = open?.outfit ?? null;

  return (
    <section className="card nudges" aria-labelledby="nudges-title">
      <p className="kicker">Forgotten in your closet</p>
      <h2 id="nudges-title">Wear these again</h2>
      <div className="nudge-list">
        {nudges.map((n) => (
          <article key={n.garment.id} className="nudge">
            <GarmentThumb g={n.garment} size={84} note={`${n.idle} days unworn`} />
            <div className="nudge-ways">
              {n.outfits.map((o, i) => (
                <button
                  key={o.map((g) => g.id).join()}
                  type="button"
                  className={`nudge-way ${open?.id === n.garment.id && open.i === i ? "on" : ""}`}
                  aria-pressed={open?.id === n.garment.id && open.i === i}
                  onClick={() => setOpen({ id: n.garment.id, i, outfit: o })}
                >
                  <span className="label-mono">Way {i + 1}</span>
                  <OutfitStrip garments={o.filter((g) => g.id !== n.garment.id)} size={44} />
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
      {chosen && open && (
        <div className="nudge-chosen">
          <div className="row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={worn.includes(open.id)}
              onClick={() => {
                void logWear(chosen.map((g) => g.id));
                bumpImpact({ outfitsPlanned: 1 });
                setWorn((w) => [...w, open.id]);
              }}
            >
              {worn.includes(open.id) ? "Logged as worn today" : "I'm wearing this today"}
            </button>
          </div>
          <TryOnPanel garments={chosen} label="Forgotten piece, restyled" source="stylist" />
        </div>
      )}
    </section>
  );
}
