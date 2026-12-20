"use client";

import { useEffect, useRef, useState } from "react";
import { useStudioSettings, type ThemeMode } from "@/lib/studioSettings";
import { PrintPicker } from "./PrintPicker";

const MODES: { id: ThemeMode; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "system", label: "Match device" },
];

/** Header button and panel for customising the studio's look. */
export function LookPanel() {
  const [open, setOpen] = useState(false);
  const [s, update] = useStudioSettings();
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const click = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("mousedown", click);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("mousedown", click);
    };
  }, [open]);

  return (
    <>
      <button ref={button} type="button" className="btn btn-ghost btn-small look-btn" aria-expanded={open} aria-controls="look-panel" onClick={() => setOpen(!open)}>
        ✦ Studio look
      </button>
      {open && (
        <div ref={panel} id="look-panel" className="look-panel" role="region" aria-label="Studio look">
          <h2>Make it yours</h2>
          <h3>Mode</h3>
          <div className="segmented" role="group" aria-label="Colour mode">
            {MODES.map((m) => (
              <button key={m.id} type="button" className="chip" aria-pressed={s.theme === m.id} onClick={() => update({ theme: m.id })}>
                {m.label}
              </button>
            ))}
          </div>
          <h3>Backdrop print</h3>
          <div className="segmented" role="group" aria-label="Backdrop choice" style={{ marginBottom: 8 }}>
            <button type="button" className="chip" aria-pressed={s.backdrop === "room"} onClick={() => update({ backdrop: "room" })}>
              Each room&apos;s own
            </button>
            <button type="button" className="chip" aria-pressed={s.backdrop === "none"} onClick={() => update({ backdrop: "none" })}>
              Plain
            </button>
          </div>
          <PrintPicker label="Backdrop print" value={s.backdrop === "room" || s.backdrop === "none" ? null : s.backdrop} onPick={(id) => update({ backdrop: id })} />
          <h3>Motion</h3>
          <label className="toggle-row">
            Moving background and floating props
            <input type="checkbox" checked={s.motion} onChange={(e) => update({ motion: e.target.checked })} />
          </label>
          <label className="toggle-row">
            Cursor trail
            <input type="checkbox" checked={s.cursor} onChange={(e) => update({ cursor: e.target.checked })} />
          </label>
          <p className="muted small">Motion also switches off if your device asks for reduced motion.</p>
        </div>
      )}
    </>
  );
}
