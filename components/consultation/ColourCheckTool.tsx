"use client";

// Standing in a shop or scrolling online: will this colour suit me?
// The garment photo is read on this device. It only leaves if you choose try-on.

import { useRef, useState } from "react";
import { ImagePicker } from "@/components/ImagePicker";
import { TryOnPanel } from "@/components/TryOnPanel";
import { nameColour, rgbToHex } from "@/lib/colors";
import { checkColour } from "@/lib/consultation/check";
import type { Season } from "@/lib/consultation/seasons";
import { detectPalette } from "@/lib/image";
import { hashString } from "@/lib/tryon";
import type { Category, Garment } from "@/lib/types";

const KINDS: { id: Category; label: string }[] = [
  { id: "top", label: "Top" }, { id: "dress", label: "Dress" }, { id: "bottom", label: "Bottom" }, { id: "outerwear", label: "Jacket or coat" },
];

export function ColourCheckTool({ season }: { season: Season }) {
  const [image, setImage] = useState<string | null>(null);
  const [colours, setColours] = useState<string[]>([]);
  const [hex, setHex] = useState<string | null>(null);
  const [kind, setKind] = useState<Category>("top");
  const [tryOn, setTryOn] = useState(false);
  const img = useRef<HTMLImageElement>(null);

  async function load(src: string) {
    setImage(src);
    setTryOn(false);
    const found = await detectPalette(src, 4);
    setColours(found);
    setHex(found[0] ?? null);
  }

  // Tapping the photo reads that exact spot (useful for white or patterned pieces).
  function tap(e: React.MouseEvent<HTMLImageElement>) {
    const el = img.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 5;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const x = ((e.clientX - box.left) / box.width) * el.naturalWidth;
    const y = ((e.clientY - box.top) / box.height) * el.naturalHeight;
    ctx.drawImage(el, x - 2, y - 2, 5, 5, 0, 0, 5, 5);
    const d = ctx.getImageData(2, 2, 1, 1).data;
    setHex(rgbToHex({ r: d[0], g: d[1], b: d[2] }));
  }

  const result = hex ? checkColour(hex, season) : null;
  const garment: Garment | null =
    image && hex
      ? {
          id: `candidate-check-${hashString(image)}`, name: `${nameColour(hex)} ${kind}`, category: kind, colorHex: hex, colorName: nameColour(hex),
          pattern: "solid", styles: [], occasions: ["casual"], warmth: 3, wears: 0, createdAt: new Date().toISOString(), image, tagSource: "manual",
        }
      : null;

  return (
    <div className="pc-check-tool">
      <p>Photograph a piece in a shop, or upload a screenshot. You&apos;ll know whether it suits you before you pay for it.</p>
      <ImagePicker label="Add the garment" help="A clear photo of one item, in daylight if you can." onPick={(p) => void load(p.dataUrl)} />
      {image && (
        <div className="pc-check-grid">
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={img} src={image} alt="The garment you're checking" onClick={tap} />
            <figcaption className="pc-fine">Tap the fabric to read that exact colour.</figcaption>
          </figure>
          {result && hex ? (
            <div className={`pc-verdict pc-verdict-${result.verdict}`} role="status" key={hex}>
              <div className="pc-dial" style={{ ["--score" as string]: result.score }}>
                <span style={{ background: hex }} />
              </div>
              <span className="pc-eyebrow">{nameColour(hex)} · match {result.score}/100</span>
              <h3>{result.title}</h3>
              <p>{result.advice}</p>
              {colours.length > 1 && (
                <div className="pc-dots" role="group" aria-label="Colours found in the photo">
                  {colours.map((c) => (
                    <button key={c} type="button" className="pc-dot" style={{ background: c }} aria-pressed={c === hex} aria-label={nameColour(c)} onClick={() => setHex(c)} />
                  ))}
                </div>
              )}
              <p className="pc-fine">Pair it with {result.pairWith.map((c) => c.name).join(", ")}.</p>
              <div className="pc-pairs" aria-hidden="true">
                {[{ hex }, ...result.pairWith].map((c, i) => (
                  <span key={i} style={{ background: c.hex }} />
                ))}
              </div>
              <div className="pc-actions">
                <select value={kind} onChange={(e) => { setKind(e.target.value as Category); setTryOn(false); }} aria-label="What is it?">
                  {KINDS.map((k) => (
                    <option key={k.id} value={k.id}>{k.label}</option>
                  ))}
                </select>
                <button type="button" className="pc-btn pc-btn-quiet" onClick={() => setTryOn(true)}>See it on me</button>
              </div>
            </div>
          ) : (
            <p className="pc-note">Tap the fabric in the photo to choose its colour.</p>
          )}
        </div>
      )}
      {tryOn && garment && <TryOnPanel key={`${garment.id}-${kind}`} garments={[garment]} label={`Colour check: ${garment.name}`} source="buy" />}
      <p className="pc-fine">Camera and shop lighting shift colours, so treat this as guidance.</p>
    </div>
  );
}
