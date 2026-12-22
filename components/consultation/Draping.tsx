"use client";

// Virtual draping, the heart of a colour consultation: swap the fabric under
// the face and compare. Runs entirely in the browser.

import { useState } from "react";
import type { Season, Shade } from "@/lib/consultation/seasons";
import { Alpaca } from "./Alpaca";

function Portrait({ photo, shade, tag }: { photo: string | null; shade: Shade; tag: string }) {
  return (
    <figure className="pc-drape">
      <div className="pc-arch" style={{ backgroundColor: shade.hex }}>
        {photo ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt={`You draped in ${shade.name}`} />
            <svg className="pc-fabric" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 14 C20 4 34 22 50 26 C66 22 80 4 100 14 L100 40 L0 40 Z" fill={shade.hex} />
              <path d="M8 40 C22 26 36 30 46 40 M92 40 C78 26 64 30 54 40" stroke="rgba(0,0,0,.14)" fill="none" />
            </svg>
          </>
        ) : (
          <Alpaca scarf={shade.hex} size={150} />
        )}
      </div>
      <figcaption>
        <span className="pc-eyebrow">{tag}</span>
        {shade.name}
      </figcaption>
    </figure>
  );
}

export function Draping({ season, photo }: { season: Season; photo: string | null }) {
  const [best, setBest] = useState(0);
  const [caution, setCaution] = useState(0);
  const a = season.best[best] ?? season.best[0];
  const b = season.caution[caution] ?? season.caution[0];
  const row = (shades: Shade[], picked: number, pick: (i: number) => void, label: string) => (
    <div className="pc-dots" role="group" aria-label={label}>
      {shades.map((c, i) => (
        <button key={c.hex} type="button" className="pc-dot" style={{ background: c.hex }} aria-pressed={i === picked} aria-label={c.name} title={c.name} onClick={() => pick(i)} />
      ))}
    </div>
  );
  return (
    <div>
      <div className="pc-drapes">
        <div>
          <Portrait photo={photo} shade={a} tag="Your colour" />
          {row(season.best, best, setBest, "Drape a flattering colour")}
        </div>
        <div>
          <Portrait photo={photo} shade={b} tag="Approach with care" />
          {row(season.caution, caution, setCaution, "Drape a cautious colour")}
        </div>
      </div>
      <p className="pc-fine">
        Look at your face, not the fabric: which side makes your skin look even and your eyes clear? Trust that over any label.
        {!photo && " Our alpaca is modelling; upload a photo to see the drapes on you."}
      </p>
    </div>
  );
}
