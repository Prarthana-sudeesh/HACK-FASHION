"use client";

// Post-try-on styling: filters, lighting and a photobooth strip. These are
// looks applied on screen to the finished image, so they cost no credits.

import { useEffect, useState, type ReactNode } from "react";

export const FILTERS = [
  { id: "original", name: "Original" },
  { id: "noir", name: "Noir B&W" },
  { id: "photobooth", name: "Photobooth" },
  { id: "film", name: "Film" },
  { id: "vintage", name: "Vintage" },
  { id: "editorial", name: "Editorial" },
  { id: "glow", name: "Soft glow" },
] as const;

export const LIGHTS = [
  { id: "studio", name: "Studio" },
  { id: "golden", name: "Golden hour" },
  { id: "daylight", name: "Daylight" },
  { id: "neon", name: "Neon night" },
  { id: "spotlight", name: "Spotlight" },
] as const;

export type FilterId = (typeof FILTERS)[number]["id"];
export type LightId = (typeof LIGHTS)[number]["id"];

function Frame({ src, art, alt, filter, light, overlay, className = "" }: { src?: string; art?: ReactNode; alt: string; filter: FilterId; light: LightId; overlay?: ReactNode; className?: string }) {
  return (
    <div className={`look-frame fx-${filter} light-${light} ${art ? "look-art" : ""} ${className}`}>
      {art ?? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} />
      )}
      <span className="look-light" aria-hidden="true" />
      {overlay}
    </div>
  );
}

export function TryOnStudio({
  src,
  art,
  alt,
  overlay,
  caption,
  extra,
  boothShots,
}: {
  src?: string;
  /** Drawn content (the dress-up character) used instead of an image. */
  art?: ReactNode;
  alt: string;
  overlay?: ReactNode;
  caption: ReactNode;
  extra?: ReactNode;
  /** Stills for the photobooth strip when the subject is drawn, not a photo. */
  boothShots?: () => Promise<string[]>;
}) {
  const [filter, setFilter] = useState<FilterId>("original");
  const [light, setLight] = useState<LightId>("studio");
  const booth = filter === "photobooth";
  const [shots, setShots] = useState<string[] | null>(null);
  useEffect(() => {
    if (!booth || !boothShots) return;
    let live = true;
    boothShots().then((s) => live && setShots(s), () => live && setShots(null));
    return () => {
      live = false;
    };
  }, [booth, boothShots]);

  return (
    <div className="tryon-studio">
      {booth ? (
        <figure className="booth">
          <div className="booth-strip">
            {(["a", "b", "c", "d"] as const).map((k, i) => (
              <Frame
                key={k}
                src={boothShots ? shots?.[i] : src}
                art={boothShots ? (shots ? undefined : <span className="booth-wait" />) : art}
                alt={i === 0 ? alt : ""}
                filter="photobooth"
                light={light}
                className={boothShots ? "" : `booth-${k}`}
              />
            ))}
            <p className="booth-foot">FitCheck Studio · {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</p>
          </div>
          <figcaption>{caption}</figcaption>
        </figure>
      ) : (
        <figure className="result-figure">
          <Frame src={src} art={art} alt={alt} filter={filter} light={light} overlay={overlay} />
          <figcaption>{caption}</figcaption>
        </figure>
      )}
      <div className="look-controls">
        {extra}
        <p className="label-mono">Filter</p>
        <div className="chips" role="group" aria-label="Filter">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.name}
            </button>
          ))}
        </div>
        <p className="label-mono">Lighting</p>
        <div className="chips" role="group" aria-label="Lighting">
          {LIGHTS.map((l) => (
            <button key={l.id} type="button" className="chip" aria-pressed={light === l.id} onClick={() => setLight(l.id)}>
              {l.name}
            </button>
          ))}
        </div>
        <p className="muted small">On-screen only. No credits used.</p>
      </div>
    </div>
  );
}

const POSES = [
  { name: "The straight-on", how: "Face the camera, feet hip-width, arms slightly away from your body.", best: true },
  { name: "Hand on hip", how: "One hand on your hip, weight on the back leg. Keep your shoulders square to the lens.", best: true },
  { name: "The walk", how: "Mid-step towards the camera, arms loose. Great for coats and wide-leg trousers.", best: false },
  { name: "Over the shoulder", how: "Turn your body three-quarters and look back. Shows off backs and collars.", best: false },
  { name: "Lean and cross", how: "Lean on a wall, cross one ankle over the other. Relaxed and editorial.", best: false },
  { name: "Seated editorial", how: "Sit on a stool, one knee up, chin slightly down. For dresses and skirts.", best: false },
];

/** Pose ideas for the photo you upload. Try-on works best with the first two. */
export function PoseTips() {
  return (
    <details className="pose-tips">
      <summary>Pose ideas for your photo</summary>
      <p className="muted small">Try-on works best with a full-body, front-facing photo, so start with the first two. Save the others for your lookbook shots.</p>
      <ul className="pose-grid">
        {POSES.map((p) => (
          <li key={p.name} className="pose-card">
            <span className="label-mono">{p.best ? "Best for try-on" : "Lookbook"}</span>
            <strong>{p.name}</strong>
            <span className="small muted">{p.how}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
