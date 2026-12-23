"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Avatar3D } from "@/components/Avatar3D";
import { OPEN_SIGN_IN, nameFromEmail, useAccount } from "@/components/SignIn";
import { useStore } from "@/components/Store";
import { StoryScene, TagBurst, type ScenePrint } from "@/components/StoryScene";
import { garmentsOf, planOutfits } from "@/lib/stylist";
import type { Occasion } from "@/lib/types";

type Answers = { occasion?: Occasion; temp?: number; print?: ScenePrint; route?: "closet" | "buy" | "thrift" };

const STEPS = [
  {
    q: "I'm getting dressed for…",
    key: "occasion",
    options: [
      { label: "Work", value: "work" },
      { label: "A night out", value: "party" },
      { label: "The weekend", value: "casual" },
      { label: "A big event", value: "formal" },
    ],
  },
  {
    q: "Outside, it's…",
    key: "temp",
    options: [
      { label: "Freezing", value: 4 },
      { label: "Mild", value: 14 },
      { label: "Sunny", value: 24 },
    ],
  },
  {
    q: "My print is…",
    key: "print",
    options: [
      { label: "Leopard", value: "leopard" },
      { label: "Polka dot", value: "polka" },
      { label: "Tartan", value: "tartan" },
      { label: "Breton stripe", value: "breton" },
    ],
  },
  {
    q: "I'd rather…",
    key: "route",
    options: [
      { label: "Wear what I own", value: "closet" },
      { label: "Buy something new", value: "buy" },
      { label: "Go second-hand", value: "thrift" },
    ],
  },
] as const;

const NEXT = {
  closet: { href: "/stylist", label: "Try it on me" },
  buy: { href: "/closet/buy", label: "Check a new piece" },
  thrift: { href: "/thrift", label: "Find it second-hand" },
};

export default function Home() {
  const { closet } = useStore();
  const [account] = useAccount();
  const [step, setStep] = useState(0); // 0 = cover, 1..4 = questions, 5 = your look
  const [answers, setAnswers] = useState<Answers>({});
  const [burst, setBurst] = useState(0);

  const go = (n: number) => {
    setBurst((b) => b + 1);
    setStep(n);
  };

  const look = useMemo(() => {
    if (step < 5 || closet.length === 0) return [];
    const best = planOutfits(closet, { occasion: answers.occasion ?? "casual", tempC: answers.temp ?? 14 }, 1)[0];
    return best ? garmentsOf(best.outfit, closet) : [];
  }, [step, closet, answers.occasion, answers.temp]);

  const q = step >= 1 && step <= 4 ? STEPS[step - 1] : null;
  const next = answers.occasion === "formal" ? { href: "/events", label: "Plan my event outfit" } : NEXT[answers.route ?? "closet"];

  return (
    <section className={`story story-step-${step}`} aria-label="Your fitting">
      <StoryScene stage={step} print={answers.print ?? null} />
      <TagBurst run={burst} />

      {step === 0 && (
        <div className="story-cover story-in">
          <p className="story-kicker">FitCheck Studio</p>
          <h1 className="story-title">
            <small>The</small> Fitting <em>Room</em>
          </h1>
          <div className="story-foot">
            <button type="button" className="story-cta" onClick={() => go(1)}>
              {account ? `Get dressed, ${nameFromEmail(account.email)}` : "Get dressed"}
            </button>
            {!account && (
              <button type="button" className="story-link" onClick={() => window.dispatchEvent(new Event(OPEN_SIGN_IN))}>
                or sign in with email
              </button>
            )}
          </div>
        </div>
      )}

      {q && (
        <div className="story-q story-in" key={step}>
          <p className="story-count">
            {step}/{STEPS.length}
          </p>
          <h2 className="story-question">{q.q}</h2>
          <div className="story-options">
            {q.options.map((o) => (
              <button
                key={o.label}
                type="button"
                className={answers[q.key] === o.value ? "on" : ""}
                onClick={() => {
                  setAnswers((a) => ({ ...a, [q.key]: o.value }));
                  go(step + 1);
                }}
              >
                {o.label}
              </button>
            ))}
          </div>
          <button type="button" className="story-back" onClick={() => go(step - 1)}>
            ← Back
          </button>
        </div>
      )}

      {step === 5 && (
        <div className="story-final story-in">
          <div className="story-final-text">
            <p className="story-count">Your look</p>
            <h2 className="story-question">Ready.</h2>
            <div className="story-final-actions">
              <Link href={next.href} className="story-cta">
                {next.label}
              </Link>
              <button type="button" className="story-link" onClick={() => go(1)}>
                Start again
              </button>
            </div>
          </div>
          <div className="story-final-avatar">
            {look.length ? <Avatar3D garments={look} label={look.map((g) => g.name).join(", ")} /> : <Link href="/closet">Add clothes to your closet</Link>}
          </div>
        </div>
      )}
    </section>
  );
}
