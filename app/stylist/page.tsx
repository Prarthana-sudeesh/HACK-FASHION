"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/components/Store";
import { TryOnPanel } from "@/components/TryOnPanel";
import { EmptyState, Notice, OutfitStrip, PageIntro, ScoreBar, Section, Spinner } from "@/components/ui";
import { switchOccasion } from "@/lib/occasion";
import { garmentsOf, planOutfits } from "@/lib/stylist";
import { OCCASIONS, type Garment, type Occasion } from "@/lib/types";

const SWITCH_TARGETS: Occasion[] = ["university", "work", "party", "casual"];

export default function StylistPage() {
  const { ready, closet, palette, profile, setProfile, loadSamples } = useStore();
  const [occasion, setOccasion] = useState<Occasion>("university");
  const [temp, setTemp] = useState(12);
  const [active, setActive] = useState<number | null>(0);
  const [switchTo, setSwitchTo] = useState<Occasion | null>(null);

  const usePalette = Boolean(palette && profile.usePaletteInPlanner);
  const picks = useMemo(() => planOutfits(closet, { occasion, tempC: temp, palette: usePalette ? palette : undefined }, 3), [closet, occasion, temp, palette, usePalette]);

  const activeGarments: Garment[] = active !== null && picks[active] ? garmentsOf(picks[active].outfit, closet) : [];
  const switched = switchTo && activeGarments.length ? switchOccasion(activeGarments, switchTo, closet) : null;

  if (!ready) return <Spinner label="Opening your closet" />;

  return (
    <div>
      <PageIntro title="Today's stylist">
        Pick the occasion and the weather. Every outfit is scored on occasion, weather, colour harmony and freshness (plus your palette, if you turn it on), and
        each score is explained.
      </PageIntro>

      <Section title="Plan an outfit">
        <div className="row" style={{ alignItems: "flex-end" }}>
          <label className="stack" htmlFor="occ" style={{ display: "flex", flexDirection: "column" }}>
            <span>Occasion</span>
            <select id="occ" value={occasion} onChange={(e) => setOccasion(e.target.value as Occasion)}>
              {OCCASIONS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
          <label htmlFor="temp" style={{ display: "flex", flexDirection: "column" }}>
            <span>Temperature: {temp}°C</span>
            <input id="temp" type="range" min={-5} max={35} value={temp} onChange={(e) => setTemp(Number(e.target.value))} />
          </label>
          <label className="row small" htmlFor="pal" style={{ fontWeight: 400 }}>
            <input id="pal" type="checkbox" disabled={!palette} checked={usePalette} onChange={(e) => void setProfile({ usePaletteInPlanner: e.target.checked })} />
            <span>{palette ? `Score with my ${palette.name} palette` : "Set a palette in Colour to score with it"}</span>
          </label>
        </div>
      </Section>

      {closet.length === 0 ? (
        <EmptyState title="Your closet is empty" action={<button className="btn btn-primary" type="button" onClick={() => void loadSamples()}>Load the sample closet</button>}>
          Add some pieces to get outfit ideas.
        </EmptyState>
      ) : picks.length === 0 ? (
        <EmptyState title="No complete outfit for this yet">
          We need a top and bottom (or a dress) that share this occasion, plus shoes. Try another occasion or add pieces.
        </EmptyState>
      ) : (
        <div className="grid grid-3">
          {picks.map((p, i) => {
            const gs = garmentsOf(p.outfit, closet);
            return (
              <section key={gs.map((g) => g.id).join()} className="card" aria-labelledby={`pick-${i}`}>
                <p className="kicker">Pick {i + 1}</p>
                <h2 id={`pick-${i}`}>{Math.round(p.total * 100)}% match</h2>
                <OutfitStrip garments={gs} size={64} />
                <ul className="factors">
                  {p.factors.map((f) => (
                    <li key={f.key}>
                      <ScoreBar label={f.label} value={f.score * 100} />
                      <span className="factor-reason">{f.reason}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={`btn ${active === i ? "btn-primary" : ""}`}
                  aria-pressed={active === i}
                  onClick={() => {
                    setActive(i);
                    setSwitchTo(null);
                  }}
                >
                  {active === i ? "Selected" : "Select this outfit"}
                </button>
              </section>
            );
          })}
        </div>
      )}

      {activeGarments.length > 0 && (
        <Section
          title="Restyle or try it on"
          kicker="Occasion switcher"
          actions={
            <Link className="btn btn-small" href={`/complete?ids=${(switched ? switched.garments : activeGarments).map((g) => g.id).join(",")}`}>
              Complete this look <span className="arrow">→</span>
            </Link>
          }
        >
          <div className="chips" role="group" aria-label="Restyle for">
            <span className="muted small">Restyle for:</span>
            {SWITCH_TARGETS.map((o) => (
              <button key={o} type="button" className="chip" aria-pressed={switchTo === o} onClick={() => setSwitchTo(switchTo === o ? null : o)}>
                {o}
              </button>
            ))}
          </div>
          {switched && (
            <div className="stack" style={{ marginTop: 12 }}>
              <Notice tone={switched.ok ? "ok" : "warn"}>{switched.note}</Notice>
              {switched.swaps.length > 0 && (
                <ul className="small">
                  {switched.swaps.map((s) => (
                    <li key={s.from.id}>
                      {s.from.name} → <strong>{s.to.name}</strong>: {s.reason}
                    </li>
                  ))}
                </ul>
              )}
              <OutfitStrip garments={switched.garments} size={72} />
            </div>
          )}
          <TryOnPanel
            garments={switched ? switched.garments : activeGarments}
            label={switched ? `${switchTo} version` : `${occasion} outfit`}
            source="stylist"
          />
        </Section>
      )}
    </div>
  );
}
