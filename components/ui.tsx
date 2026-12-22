"use client";

import type { ReactNode } from "react";
import { nameColour } from "@/lib/colors";
import type { Garment } from "@/lib/types";

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <span className="spinner-wrap" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}…</span>
    </span>
  );
}

export function ErrorNote({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return (
    <div className="note note-error" role="alert">
      <span>{children}</span>
      {onRetry && (
        <button type="button" className="btn btn-small" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" | "ok" }) {
  return <div className={`note note-${tone}`}>{children}</div>;
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {children && <div className="muted">{children}</div>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

/** Tells the user whether a result came from the AI or from the deterministic mock. */
export function SourceTag({ source, fallback }: { source: "ai" | "mock"; fallback?: string }) {
  return (
    <span className={`tag ${source === "ai" ? "tag-ai" : "tag-mock"}`} title={fallback}>
      {source === "ai" ? "AI analysis" : "Mock analysis"}
    </span>
  );
}

export function ScoreBar({ value, label, max = 100 }: { value: number; label: string; max?: number }) {
  const pct = Math.round((value / max) * 100);
  return (
    <div className="scorebar">
      <div className="scorebar-head">
        <span>{label}</span>
        <span className="mono">{pct}%</span>
      </div>
      <div className="scorebar-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className="scorebar-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Swatch({ hex, name, size = 22, highlight }: { hex: string; name?: string; size?: number; highlight?: boolean }) {
  const label = name ?? nameColour(hex);
  return (
    <span className={`swatch ${highlight ? "swatch-hl" : ""}`} title={`${label} ${hex}`}>
      <span className="swatch-dot" style={{ background: hex, width: size, height: size }} aria-hidden="true" />
      <span className="swatch-label">{label}</span>
    </span>
  );
}

export function GarmentThumb({ g, size = 72, note }: { g: Garment; size?: number; note?: ReactNode }) {
  return (
    <figure className="thumb" style={{ width: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={g.image} alt={g.name} width={size} height={Math.round(size * 1.15)} />
      <figcaption>
        <span className="thumb-name">{g.name}</span>
        {note && <span className="thumb-note">{note}</span>}
      </figcaption>
    </figure>
  );
}

export function OutfitStrip({ garments, size = 72 }: { garments: Garment[]; size?: number }) {
  return (
    <div className="strip">
      {garments.map((g) => (
        <GarmentThumb key={g.id} g={g} size={size} />
      ))}
    </div>
  );
}

export function Section({ title, kicker, children, actions }: { title: string; kicker?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="card">
      <header className="card-head">
        <div>
          {kicker && <p className="kicker">{kicker}</p>}
          <h2>{title}</h2>
        </div>
        {actions && <div className="card-actions">{actions}</div>}
      </header>
      {children}
    </section>
  );
}

export function PageIntro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="page-intro">
      <h1>{title}</h1>
      <p className="lead">{children}</p>
    </div>
  );
}

export const money = (n: number | null | undefined, currency = "£") => (n === null || n === undefined ? "–" : `${currency}${n.toFixed(2)}`);

/** Fine print, folded away behind a small "i" so pages stay short. */
export function Info({ children, label = "Details" }: { children: ReactNode; label?: string }) {
  return (
    <details className="info">
      <summary>
        <span aria-hidden="true">i</span> {label}
      </summary>
      <div className="info-body small muted">{children}</div>
    </details>
  );
}
