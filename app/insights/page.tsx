"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/components/Store";
import { SustainabilityPanel } from "@/components/SustainabilityPanel";
import { ImpactStrip } from "@/components/ImpactStrip";
import { EmptyState, OutfitStrip, PageIntro, ScoreBar, Section, Spinner, money } from "@/components/ui";
import { costPerWear, versatility } from "@/lib/compatibility";
import { daysSinceWorn, enumerateOutfits, scoreOutfit } from "@/lib/stylist";
import type { Garment } from "@/lib/types";

const FORGOTTEN_DAYS = 30;

export default function InsightsPage() {
  const { ready, closet, lookbook, removeLookbook, logWear, resetAll } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const now = new Date();

  const vers = useMemo(() => versatility(closet), [closet]);
  const forgotten = useMemo(
    () =>
      closet
        .filter((g) => {
          const d = daysSinceWorn(g, new Date());
          return d === null || d > FORGOTTEN_DAYS;
        })
        .map((g) => {
          // Improvement over a plain list: suggest the best outfit that brings it back.
          const best = enumerateOutfits(closet, { mustInclude: g.id, limit: 400 })
            .map((o) => scoreOutfit(o, { occasion: g.occasions[0] ?? "casual", tempC: 14 }))
            .sort((a, b) => b.total - a.total)[0];
          return { g, best };
        }),
    [closet],
  );
  const wornRecently = closet.filter((g) => {
    const d = daysSinceWorn(g, now);
    return d !== null && d <= FORGOTTEN_DAYS;
  }).length;
  const utilisation = closet.length ? wornRecently / closet.length : 0;
  const cpw = closet
    .map((g) => ({ g, cpw: costPerWear(g.price, g.wears) }))
    .filter((x): x is { g: Garment; cpw: number } => x.cpw !== null)
    .sort((a, b) => b.cpw - a.cpw);
  const topVersatile = [...closet].sort((a, b) => (vers.get(b.id) ?? 0) - (vers.get(a.id) ?? 0)).slice(0, 5);
  const secondHand = closet.filter((g) => g.secondHand).map((g) => g.category);
  const byId = new Map(closet.map((g) => [g.id, g]));

  if (!ready) return <Spinner label="Crunching your closet" />;
  if (closet.length === 0) return <EmptyState title="No insights yet">Add pieces to your closet to see insights.</EmptyState>;

  return (
    <div>
      <PageIntro title="Insights">What you wear, what you forget, what it costs.</PageIntro>
      <ImpactStrip />

      <div className="grid grid-2">
        <Section title="Utilisation" kicker="Last 30 days">
          <ScoreBar label={`${wornRecently} of ${closet.length} pieces worn`} value={utilisation * 100} />
          <p className="muted small">Log wears from any try-on or piece with “I wore this today”.</p>
        </Section>
        <Section title="Most versatile" kicker="Valid outfits per piece">
          <ol className="small">
            {topVersatile.map((g) => (
              <li key={g.id}>
                {g.name}: <strong>{vers.get(g.id) ?? 0}</strong> outfits
              </li>
            ))}
          </ol>
        </Section>
      </div>

      <Section title={`Forgotten pieces (${forgotten.length})`} kicker={`Not worn in ${FORGOTTEN_DAYS}+ days`}>
        {forgotten.length === 0 ? (
          <p className="ok">You&apos;ve worn everything recently.</p>
        ) : (
          <div className="grid grid-2">
            {forgotten.slice(0, 6).map(({ g, best }) => {
              const d = daysSinceWorn(g, now);
              const outfit = best ? Object.values(best.outfit).map((id) => byId.get(id)).filter((x): x is Garment => Boolean(x)) : [];
              return (
                <div key={g.id} className="stack">
                  <p>
                    <strong>{g.name}</strong> <span className="muted small">{d === null ? "never worn" : `${d} days`}</span>
                  </p>
                  {best ? (
                    <>
                      <OutfitStrip garments={outfit} size={52} />
                      <p className="small muted">Bring it back: {Math.round(best.total * 100)}% match for {g.occasions[0] ?? "casual"}.</p>
                      <button type="button" className="btn btn-small" onClick={() => void logWear(outfit.map((x) => x.id))}>
                        I&apos;ll wear this
                      </button>
                    </>
                  ) : (
                    <p className="small muted">
                      No complete outfit with it yet. <Link href={`/thrift?garment=${encodeURIComponent(g.id)}`}>Find what it needs</Link>.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Section>

      <Section title="Cost per wear" kicker="Price ÷ wears">
        {cpw.length === 0 ? (
          <p className="muted">Add prices to your pieces to see cost per wear.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Piece</th>
                  <th scope="col">Price</th>
                  <th scope="col">Wears</th>
                  <th scope="col">Cost per wear</th>
                  <th scope="col">Wears to reach £2</th>
                </tr>
              </thead>
              <tbody>
                {cpw.map(({ g, cpw: c }) => (
                  <tr key={g.id}>
                    <td>{g.name}</td>
                    <td>{money(g.price)}</td>
                    <td>{g.wears}</td>
                    <td>
                      <strong>{money(c)}</strong>
                    </td>
                    <td className="muted">{c > 2 ? Math.max(0, Math.ceil((g.price ?? 0) / 2) - g.wears) : "reached"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {secondHand.length > 0 && <SustainabilityPanel categories={secondHand} title={`Your ${secondHand.length} second-hand piece(s)`} />}

      <Section title={`Lookbook (${lookbook.length})`} kicker="Saved try-ons and outfits">
        {lookbook.length === 0 ? (
          <EmptyState title="Nothing saved yet">Save any try-on result to build your lookbook.</EmptyState>
        ) : (
          <div className="grid grid-3">
            {lookbook.map((e) => {
              const expired = e.expiresAt ? new Date(e.expiresAt).getTime() < now.getTime() : true;
              const gs = e.garmentIds.map((id) => byId.get(id)).filter((x): x is Garment => Boolean(x));
              return (
                <div key={e.id} className="stack">
                  {e.resultUrl && !expired ? (
                    <figure className="result-figure">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={e.resultUrl} alt={`AI-generated try-on: ${e.label}`} />
                      <figcaption>
                        <span className="tag tag-ai">AI-generated</span>
                      </figcaption>
                    </figure>
                  ) : (
                    <OutfitStrip garments={gs} size={56} />
                  )}
                  <p className="small">
                    <strong>{e.label}</strong>
                    <br />
                    <span className="muted">
                      {new Date(e.createdAt).toLocaleDateString("en-GB")} · {e.source}
                      {e.resultUrl && expired ? " · try-on image expired (24 h)" : ""}
                      {e.mock ? " · mock" : ""}
                    </span>
                  </p>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => void removeLookbook(e.id)}>
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Section>

      <Section title="Your data" kicker="Stored on this device">
        <p className="small muted">Your closet, photos, palette and lookbook live in this browser (IndexedDB). Nothing is stored on our server.</p>
        {confirmReset ? (
          <div className="row">
            <span>Delete everything on this device and reload the sample closet?</span>
            <button type="button" className="btn btn-primary" onClick={() => void resetAll().then(() => setConfirmReset(false))}>
              Yes, delete
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" className="btn" onClick={() => setConfirmReset(true)}>
            Delete my data
          </button>
        )}
      </Section>
    </div>
  );
}
