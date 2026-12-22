"use client";

// Takes a palette colour into the Clothsy try-on: we draw a plain knit in that
// shade and hand it to the studio's existing TryOnPanel.

import { useState } from "react";
import { TryOnPanel } from "@/components/TryOnPanel";
import type { Season, Shade } from "@/lib/consultation/seasons";
import type { Garment } from "@/lib/types";

function drawKnit(hex: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 700;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 600, 700);
  const body = new Path2D(
    "M225 110 C250 150 350 150 375 110 L460 140 L560 470 L485 495 L430 300 L430 610 L170 610 L170 300 L115 495 L40 470 L140 140 Z",
  );
  ctx.fillStyle = hex;
  ctx.fill(body);
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineWidth = 3;
  ctx.stroke(body);
  ctx.stroke(new Path2D("M225 110 C250 172 350 172 375 110 M170 575 H430 M170 300 L185 190 M430 300 L415 190 M52 438 L126 462 M548 438 L474 462"));
  return canvas.toDataURL("image/jpeg", 0.92);
}

function knit(shade: Shade): Garment {
  return {
    id: `candidate-colour-${shade.hex.slice(1)}`,
    name: `${shade.name} knit`,
    category: "top",
    colorHex: shade.hex,
    colorName: shade.name,
    pattern: "solid",
    styles: [],
    occasions: ["casual"],
    warmth: 3,
    wears: 0,
    createdAt: new Date().toISOString(),
    image: drawKnit(shade.hex),
    tagSource: "manual",
  };
}

export function GarmentTryOn({ season }: { season: Season }) {
  const [garment, setGarment] = useState<Garment | null>(null);
  return (
    <div>
      <p>Choose a shade and see a knit in that colour on your own full-length photo.</p>
      <div className="pc-dots" role="group" aria-label="Choose a shade to try on">
        {season.best.map((c) => (
          <button key={c.hex} type="button" className="pc-dot" style={{ background: c.hex }} aria-pressed={garment?.colorHex === c.hex} aria-label={c.name} title={c.name} onClick={() => setGarment(knit(c))} />
        ))}
      </div>
      {garment && <TryOnPanel key={garment.id} garments={[garment]} label={`${season.name}: ${garment.name}`} source="stylist" />}
    </div>
  );
}
