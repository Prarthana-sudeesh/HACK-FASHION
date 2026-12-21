"use client";

import { PRINTS, type PrintId } from "@/lib/prints";
import { Print } from "./Print";

export function PrintPicker({ value, onPick, label }: { value: PrintId | null; onPick: (id: PrintId) => void; label: string }) {
  return (
    <div className="print-grid" role="group" aria-label={label}>
      {PRINTS.map((p) => (
        <button key={p.id} type="button" className="print-swatch" aria-pressed={value === p.id} onClick={() => onPick(p.id)}>
          <span className="print-swatch-art">
            <Print id={p.id} />
          </span>
          <span className="print-swatch-name">{p.name}</span>
        </button>
      ))}
    </div>
  );
}
