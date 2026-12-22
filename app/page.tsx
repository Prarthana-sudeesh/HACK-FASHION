"use client";

import Link from "next/link";
import { useStore } from "@/components/Store";
import { Print } from "@/components/Print";
import { PrintPicker } from "@/components/PrintPicker";
import { PropArt } from "@/components/Props";
import { Spinner } from "@/components/ui";
import { ROOMS } from "@/lib/rooms";
import { useStudioSettings } from "@/lib/studioSettings";

const PATHS = [
  {
    href: "/events",
    step: "New · about 30 s",
    title: "Dress me for an event",
    body: "Christmas dinner, a baptism, a wedding: we work out the dress code.",
    cta: "Plan an event outfit",
  },
  {
    href: "/inspire",
    step: "Flow 1 · about 60 s",
    title: "Recreate a look you love",
    body: "Rebuild a saved look from your closet.",
    cta: "Start with inspiration",
  },
  {
    href: "/closet/buy",
    step: "Flow 2 · about 45 s",
    title: "Should I buy this?",
    body: "Check it against your closet first.",
    cta: "Check a purchase",
  },
  {
    href: "/thrift",
    step: "Flow 3 · about 30 s",
    title: "Find it second-hand",
    body: "Search pre-loved and see what you save.",
    cta: "Thrift it",
  },
];

export default function Home() {
  const { ready, closet, profile } = useStore();
  const [look, setLook] = useStudioSettings();
  if (!ready) return <Spinner label="Opening your closet" />;
  const checks = [
    { done: closet.length > 0, label: `Closet: ${closet.length} pieces${closet.some((g) => g.sample) ? " (sample closet loaded)" : ""}`, href: "/closet" },
    { done: Boolean(profile.personPhoto), label: "Add a photo of yourself for try-on (with consent)", href: "/stylist" },
    { done: Boolean(profile.paletteId), label: "Find or pick your colour palette", href: "/colour" },
    { done: profile.aesthetics.length > 0, label: "Choose your style preferences", href: "/colour#styles" },
  ];
  return (
    <div>
      <section className="cover" aria-labelledby="cover-title">
        <h1 id="cover-title" className="cover-split">
          <span>FitCheck</span>
          <span>Studio</span>
        </h1>
        <p className="cover-sub">Your closet, tried on.</p>
      </section>

      <div className="section-title">
        <h2>The rooms</h2>
        <span>Five rooms · one closet</span>
      </div>
      <div className="rooms">
        {ROOMS.map((r) => (
          <Link key={r.id} href={r.links[0].href} className={`room-card theme-${r.id}`}>
            <span className="room-card-print">
              <Print id={r.print} />
              <span className="room-card-prop">
                <PropArt prop={r.prop} size={70} />
              </span>
            </span>
            <span className="room-card-body">
              <span className="room-card-num">Room {r.number}</span>
              <h2>{r.name}</h2>
              <span className="room-card-go">{r.links.map((l) => l.label).join(" · ")} →</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="section-title">
        <h2>Start with a flow</h2>
        <span>Four flows · under 3 minutes</span>
      </div>
      <div className="paths">
        {PATHS.map((p) => (
          <Link key={p.href} href={p.href} className="path">
            <span className="path-step">{p.step}</span>
            <h2>{p.title}</h2>
            <p className="muted">{p.body}</p>
            <span className="btn btn-primary" aria-hidden="true">
              {p.cta} →
            </span>
          </Link>
        ))}
      </div>
      <div className="grid">
        <section className="card">
          <h2>Set up in a minute</h2>
          <ul className="checklist">
            {checks.map((c) => (
              <li key={c.label}>
                <span className={`check ${c.done ? "check-done" : ""}`} aria-hidden="true">
                  {c.done ? "✓" : ""}
                </span>
                <Link href={c.href}>{c.label}</Link>
                <span className="visually-hidden">{c.done ? "(done)" : "(to do)"}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="section-title">
        <h2>The print room</h2>
        <span>Pick a backdrop</span>
      </div>
      <PrintPicker label="Studio backdrop print" value={look.backdrop === "room" || look.backdrop === "none" ? null : look.backdrop} onPick={(id) => setLook({ backdrop: id })} />
      <p className="muted small" style={{ marginTop: 8 }}>
        {look.backdrop === "none" ? null : (
          <button type="button" className="btn btn-small" onClick={() => setLook({ backdrop: "none" })}>
            Plain backdrop
          </button>
        )}
      </p>
    </div>
  );
}
