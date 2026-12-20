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
    href: "/inspire",
    step: "Flow 1 · about 60 s",
    title: "Recreate a look you love",
    body: "Upload an inspiration screenshot. We break it down, rebuild it from your closet, list what's missing, and you see it on you.",
    cta: "Start with inspiration",
  },
  {
    href: "/closet/buy",
    step: "Flow 2 · about 45 s",
    title: "Should I buy this?",
    body: "Snap a product photo. See how many new outfits it unlocks, what you already own like it, its cost per wear, then try it on with your own pieces.",
    cta: "Check a purchase",
  },
  {
    href: "/thrift",
    step: "Flow 3 · about 30 s",
    title: "Find it second-hand",
    body: "Turn any piece into targeted Vinted, Depop, eBay and Oxfam searches, check it fits your closet, and see the water and CO₂e you save.",
    cta: "Thrift it",
  },
];

export default function Home() {
  const { ready, closet, profile, status } = useStore();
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
        <p className="cover-sub">Your closet, tried on. Style what you own. See it on you first.</p>
        <div className="cover-columns">
          <p>
            FitCheck Studio is a styling house built around one closet: yours. Recreate a look you saved, check a piece before you pay, and find it
            second-hand.
          </p>
          <div className="cover-prop">
            <PropArt prop="heel" size={110} />
          </div>
          <p>
            Five rooms work together, each with its own colour and print. Every flow ends the same way, with you wearing it through a Clothsy AI
            try-on.
          </p>
        </div>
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
              <span className="muted small">{r.blurb}</span>
              <span className="room-card-go">{r.links.map((l) => l.label).join(" · ")} →</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="section-title">
        <h2>Start with a flow</h2>
        <span>Three demos · under 3 minutes</span>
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
      <div className="grid grid-2">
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
        <section className="card">
          <h2>How it works</h2>
          <ul className="small">
            <li>Each garment is one Clothsy try-on; its result becomes the next layer. Layers are cached for 23 h, so repeats are free.</li>
            <li>You always see the credit cost before a try-on runs.</li>
            <li>Scores come from a transparent stylist (occasion, weather, colour harmony, freshness, palette), so every pick is explained.</li>
            <li>
              Running in {status?.tryon === "live" ? "live" : "mock"} try-on mode and {status?.ai === "live" ? "live" : "mock"} AI mode
              {status?.tryon !== "live" || status?.ai !== "live" ? ": add keys in .env.local to go live." : "."}
            </li>
          </ul>
        </section>
      </div>
      <div className="section-title">
        <h2>The print room</h2>
        <span>Pick a backdrop for the whole studio</span>
      </div>
      <PrintPicker label="Studio backdrop print" value={look.backdrop === "room" || look.backdrop === "none" ? null : look.backdrop} onPick={(id) => setLook({ backdrop: id })} />
      <p className="muted small" style={{ marginTop: 8 }}>
        {look.backdrop === "room" ? "Each room uses its own print right now." : (
          <button type="button" className="btn btn-small" onClick={() => setLook({ backdrop: "room" })}>
            Back to each room&apos;s own print
          </button>
        )}
      </p>
    </div>
  );
}
