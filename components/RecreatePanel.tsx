"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { matchPieces, recreationScore } from "@/lib/matching";
import { queryFromPiece } from "@/lib/shopping";
import type { Garment, InspirationPiece, LookbookEntry } from "@/lib/types";
import { ShopLinks } from "./ShopLinks";
import { useStore } from "./Store";
import { TryOnPanel } from "./TryOnPanel";
import { EmptyState, ScoreBar, Swatch } from "./ui";

/**
 * Match a list of target pieces to the closet, let the user swap matches,
 * list what's missing (with shopping links), and try the recreated outfit on.
 */
export function RecreatePanel({ pieces, label, source, showShopping = true }: { pieces: InspirationPiece[]; label: string; source: LookbookEntry["source"]; showShopping?: boolean }) {
  const { closet } = useStore();
  const matches = useMemo(() => matchPieces(pieces, closet), [pieces, closet]);
  const [override, setOverride] = useState<Record<number, string | null>>({});
  useEffect(() => setOverride({}), [pieces]);

  const chosen: (Garment | null)[] = matches.map((m, i) => {
    if (i in override) return closet.find((g) => g.id === override[i]) ?? null;
    return m.matched && m.best ? m.best.garment : null;
  });
  const outfit = chosen.filter((g): g is Garment => Boolean(g));
  const missing = pieces.filter((_, i) => !chosen[i]);
  const score = recreationScore(matches);

  if (closet.length === 0) return <EmptyState title="Your closet is empty">Add a few pieces (or load the sample closet) to recreate looks.</EmptyState>;

  return (
    <div className="stack">
      <ScoreBar label={`Your closet covers ${score}% of this look`} value={score} />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Look piece</th>
              <th scope="col">From your closet</th>
              <th scope="col">Match</th>
            </tr>
          </thead>
          <tbody>
            {matches.map((m, i) => {
              const g = chosen[i];
              const options = [m.best, ...m.alternatives].filter((x): x is { garment: Garment; score: number } => Boolean(x));
              return (
                <tr key={`${m.piece.category}-${i}`}>
                  <td>
                    <Swatch hex={m.piece.colorHex} size={14} name={m.piece.description} />
                    <div className="muted small">{m.piece.category}</div>
                  </td>
                  <td>
                    {g ? (
                      <div className="row">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={g.image} alt="" width={44} height={50} style={{ borderRadius: 6, objectFit: "cover" }} />
                        <span>{g.name}</span>
                      </div>
                    ) : (
                      <span className="muted">Missing</span>
                    )}
                    {options.length > 0 && (
                      <label className="small muted" style={{ display: "block", marginTop: 4 }}>
                        <span className="visually-hidden">Choose a piece for {m.piece.description}</span>
                        <select
                          value={g?.id ?? ""}
                          onChange={(e) => setOverride({ ...override, [i]: e.target.value || null })}
                          aria-label={`Choose a piece for ${m.piece.description}`}
                        >
                          <option value="">None (add to shopping list)</option>
                          {options.map((o) => (
                            <option key={o.garment.id} value={o.garment.id}>
                              {o.garment.name} ({Math.round(o.score * 100)}%)
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </td>
                  <td>
                    {m.best && g?.id === m.best.garment.id ? (
                      <>
                        <span className="mono">{Math.round(m.best.score * 100)}%</span>
                        <div className="muted small">{m.best.reasons.join(" · ")}</div>
                      </>
                    ) : g ? (
                      <span className="muted small">your pick</span>
                    ) : (
                      <span className="muted small">no close match</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {outfit.length > 0 ? (
        <TryOnPanel garments={outfit} label={label} source={source} />
      ) : (
        <EmptyState title="Nothing in your closet matches yet">Use the shopping list below to find the pieces.</EmptyState>
      )}

      {showShopping && missing.length > 0 && (
        <div className="stack">
          <h3>Shopping list: {missing.length} missing piece{missing.length === 1 ? "" : "s"}</h3>
          <p className="muted small">Budget and second-hand searches. Colours in your palette are highlighted.</p>
          {missing.map((p, i) => (
            <div key={`${p.description}-${i}`} className="card" style={{ marginBottom: 0, padding: 14 }}>
              <p className="row">
                <Swatch hex={p.colorHex} name={p.description} />
                <Link className="small" href={`/thrift?q=${encodeURIComponent(p.description)}&category=${p.category}&color=${encodeURIComponent(p.colorHex)}&pattern=${p.pattern}`}>
                  Thrift it →
                </Link>
              </p>
              <ShopLinks query={queryFromPiece(p, "budget")} compact />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
