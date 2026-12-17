"use client";

import Link from "next/link";
import { useStore } from "@/components/Store";
import { Spinner } from "@/components/ui";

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
  if (!ready) return <Spinner label="Opening your closet" />;
  const checks = [
    { done: closet.length > 0, label: `Closet: ${closet.length} pieces${closet.some((g) => g.sample) ? " (sample closet loaded)" : ""}`, href: "/closet" },
    { done: Boolean(profile.personPhoto), label: "Add a photo of yourself for try-on (with consent)", href: "/stylist" },
    { done: Boolean(profile.paletteId), label: "Find or pick your colour palette", href: "/colour" },
    { done: profile.aesthetics.length > 0, label: "Choose your style preferences", href: "/colour#styles" },
  ];
  return (
    <div>
      <section className="hero page-intro">
        <p className="kicker">Your AI stylist</p>
        <h1>Style what you own. Buy less, better. See it on you first.</h1>
        <p className="lead">
          One closet powers everything: inspiration, colour, trends and second-hand finds all end with a Clothsy AI try-on on your own photo.
        </p>
      </section>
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
    </div>
  );
}
