"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/components/Store";
import { TryOnPanel } from "@/components/TryOnPanel";
import { EmptyState, OutfitStrip, PageIntro, Spinner } from "@/components/ui";
import { capsuleOutfits, suggestCapsule } from "@/lib/wardrobe";

const SHOW = 12;

export default function CapsulePage() {
  const { ready, closet, loadSamples } = useStore();
  const pickable = useMemo(() => closet.filter((g) => g.category !== "accessory"), [closet]);
  const [ids, setIds] = useState<string[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [more, setMore] = useState(false);

  const selected = useMemo(() => {
    const chosen = ids ?? suggestCapsule(closet, 10).map((g) => g.id);
    return pickable.filter((g) => chosen.includes(g.id));
  }, [ids, closet, pickable]);
  const outfits = useMemo(() => capsuleOutfits(selected), [selected]);

  if (!ready) return <Spinner label="Opening your closet" />;
  if (closet.length === 0)
    return (
      <EmptyState title="Your closet is empty" action={<button className="btn btn-primary" type="button" onClick={() => void loadSamples()}>Load the sample closet</button>}>
        Add some pieces to build a capsule.
      </EmptyState>
    );

  const toggle = (id: string) => {
    const cur = selected.map((g) => g.id);
    setIds(cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
    setOpen(null);
  };
  const shown = more ? outfits : outfits.slice(0, SHOW);

  return (
    <div>
      <PageIntro title="Capsule wardrobe">Pick about ten pieces. See every outfit they make.</PageIntro>

      <div className="capsule-count" aria-live="polite">
        <strong>{selected.length}</strong> pieces <span aria-hidden="true">→</span> <strong>{outfits.length}</strong> outfits
      </div>
      <div className="row">
        <button type="button" className="btn" onClick={() => setIds(suggestCapsule(closet, 10).map((g) => g.id))}>
          Build one for me
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setIds([])}>
          Clear
        </button>
      </div>

      <ul className="capsule-grid" aria-label="Your closet">
        {pickable.map((g) => {
          const on = selected.some((s) => s.id === g.id);
          return (
            <li key={g.id}>
              <button type="button" className={`capsule-piece ${on ? "on" : ""}`} aria-pressed={on} onClick={() => toggle(g.id)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.image} alt="" />
                <span>{g.name}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <h2 className="capsule-h">The outfits</h2>
      {outfits.length === 0 ? (
        <p className="muted">Add a top and a bottom (or a dress) and shoes to make outfits.</p>
      ) : (
        <>
          <ol className="capsule-outfits">
            {shown.map((o, i) => (
              <li key={o.map((g) => g.id).join()}>
                <button type="button" className={`capsule-outfit ${open === i ? "on" : ""}`} aria-pressed={open === i} onClick={() => setOpen(open === i ? null : i)}>
                  <OutfitStrip garments={o} size={46} />
                </button>
              </li>
            ))}
          </ol>
          {outfits.length > SHOW && (
            <button type="button" className="btn btn-ghost" onClick={() => setMore(!more)}>
              {more ? "Show fewer" : `Show all ${outfits.length}`}
            </button>
          )}
        </>
      )}

      {open !== null && shown[open] && (
        <section className="card">
          <p className="kicker">Outfit {open + 1}</p>
          <TryOnPanel garments={shown[open]} label="Capsule outfit" source="stylist" />
        </section>
      )}
    </div>
  );
}
