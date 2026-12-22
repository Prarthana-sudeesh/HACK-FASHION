"use client";

import Link from "next/link";
import { Print } from "@/components/Print";
import { useStore } from "@/components/Store";
import { ROOMS, STUDIO_TICKER } from "@/lib/rooms";
import { Spinner } from "@/components/ui";

const CHAPTERS = [
  {
    href: "/inspire",
    image: "/samples/inspo-autumn-layers.png",
    title: "Recreate a look you love",
    body: "Upload an inspiration screenshot. We break it down, rebuild it from your closet, list what's missing, and you see it on you.",
    cta: "Start with inspiration",
  },
  {
    href: "/complete",
    image: "/samples/inspo-street-tailoring.png",
    title: "Complete the look",
    body: "Choose an outfit you own. The stylist suggests the pieces that would finish it, then finds them in your size and fit: second-hand on Depop and Vinted, or new from ASOS and Aelfric Eden.",
    cta: "Finish an outfit",
  },
  {
    href: "/events",
    image: "/samples/black-slip-dress.png",
    title: "Dress me for an event",
    body: "Christmas dinner, a baptism, a wedding: the event stylist works out the dress code, applies the event's rules and builds the outfit from your closet.",
    cta: "Plan an event outfit",
  },
  {
    href: "/closet/buy",
    image: "/samples/shop-burgundy-coat.png",
    title: "Should I buy this?",
    body: "Snap a product photo. See how many new outfits it unlocks, what you already own like it, its cost per wear, then try it on with your own pieces.",
    cta: "Check a purchase",
  },
  {
    href: "/thrift",
    image: "/samples/camel-coat.png",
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
    { done: Boolean(profile.fitProfile?.sizes && Object.values(profile.fitProfile.sizes).some(Boolean)), label: "Add your sizes and fit preference", href: "/complete#fit" },
    { done: Boolean(profile.paletteId), label: "Find or pick your colour palette", href: "/colour" },
    { done: profile.aesthetics.length > 0, label: "Choose your style preferences", href: "/colour#styles" },
  ];
  return (
    <div>
      <section className="hero">
        <div className="hero-copy">
          <p className="kicker fade-up" style={{ ["--d" as string]: "0.1s" }}>
            The AI stylist · Autumn edit
          </p>
          <h1>
            <span className="line">
              <span style={{ ["--i" as string]: 0 }}>Style what</span>
            </span>
            <span className="line">
              <span style={{ ["--i" as string]: 1 }}>you own.</span>
            </span>
            <span className="line">
              <span style={{ ["--i" as string]: 2 }}>
                <em>Then</em> finish it.
              </span>
            </span>
          </h1>
          <p className="lead fade-up" style={{ ["--d" as string]: "0.7s" }}>
            One closet powers everything: inspiration, colour, trends and the pieces that complete an outfit, sourced second-hand or new in your size. Every flow ends with a Clothsy AI try-on on your own photo.
          </p>
          <div className="hero-actions fade-up" style={{ ["--d" as string]: "0.9s" }}>
            <Link href="/complete" className="btn btn-primary">
              Complete a look <span className="arrow">→</span>
            </Link>
            <Link href="/closet" className="btn btn-ghost">
              Open your closet
            </Link>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <figure className="plate plate-a">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/samples/inspo-autumn-layers.png" alt="" />
            <figcaption>Look 01 · Autumn layers</figcaption>
          </figure>
          <figure className="plate plate-b">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/samples/cream-knit.png" alt="" />
          </figure>
        </div>
        <span className="scroll-cue">Scroll</span>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...STUDIO_TICKER, ...STUDIO_TICKER].map((m, i) => (
            <span key={`${m}-${i}`}>{m}</span>
          ))}
        </div>
      </div>

      <div className="chapters">
        {CHAPTERS.map((c, i) => (
          <Link key={c.href} href={c.href} className="chapter">
            <div className="chapter-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image} alt="" data-parallax="-0.08" />
            </div>
            <div className="chapter-body">
              <span className="chapter-num">{String(i + 1).padStart(2, "0")}</span>
              <h2>{c.title}</h2>
              <p>{c.body}</p>
              <span className="chapter-link">
                {c.cta} <span className="arrow">→</span>
              </span>
            </div>
          </Link>
        ))}
      </div>

      <blockquote className="quote">
        <p>&ldquo;The most sustainable piece is the one you already own. The next best is the one that finishes it.&rdquo;</p>
        <cite>The FitCheck approach</cite>
      </blockquote>

      <section className="rooms-section" aria-labelledby="rooms-title">
        <div className="section-title">
          <h2 id="rooms-title">The rooms</h2>
          <span>Five rooms · one closet</span>
        </div>
        <div className="rooms">
          {ROOMS.map((r) => (
            <Link key={r.id} href={r.links[0].href} className={`room-card theme-${r.id}`}>
              <span className="room-card-print">
                <Print id={r.print} />
              </span>
              <span className="room-card-body">
                <span className="room-card-num">Room {String(r.number).padStart(2, "0")}</span>
                <h3>{r.name}</h3>
                <span className="room-card-blurb">{r.blurb}</span>
                <span className="room-card-go">
                  {r.links.map((l) => l.label).join(" · ")} <span className="arrow">→</span>
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid grid-2">
        <section className="card">
          <p className="kicker">Begin</p>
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
          <p className="kicker">Method</p>
          <h2>How it works</h2>
          <ul className="small">
            <li>Each garment is one Clothsy try-on; its result becomes the next layer. Layers are cached for 23 h, so repeats are free.</li>
            <li>You always see the credit cost before a try-on runs.</li>
            <li>Scores come from a transparent stylist (occasion, weather, colour harmony, freshness, palette), so every pick is explained.</li>
            <li>Sourcing uses search links only: no scraping and no invented prices. Compare on the site.</li>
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
