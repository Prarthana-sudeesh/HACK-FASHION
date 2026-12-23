"use client";

import type { ReactNode } from "react";
import type { Garment } from "@/lib/types";
import { Swatch } from "./ui";

export function GarmentCard({ g, onClick, pressed, extra }: { g: Garment; onClick?: () => void; pressed?: boolean; extra?: ReactNode }) {
  const body = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <span className="garment-media">
        <img src={g.image} alt="" loading="lazy" />
      </span>
      <span className="garment-name">{g.name}</span>
      <span className="garment-meta">
        <Swatch hex={g.colorHex} size={12} name={g.colorName} />
        <span>{g.category}</span>
        {g.secondHand && <span className="tag tag-plain">second-hand</span>}
      </span>
      {extra}
    </>
  );
  return onClick ? (
    <button type="button" className="garment-card" onClick={onClick} aria-pressed={pressed} aria-label={`${g.name}, ${g.colorName} ${g.category}`}>
      {body}
    </button>
  ) : (
    <div className="garment-card">{body}</div>
  );
}
