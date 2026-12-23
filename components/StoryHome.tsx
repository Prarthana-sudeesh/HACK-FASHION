"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { demoModelPhoto } from "@/components/Avatar3D";
import { useLook } from "@/components/DressUpAvatar";
import { ImpactStrip } from "@/components/ImpactStrip";
import { TryOnPanel } from "@/components/TryOnPanel";
import { OPEN_SIGN_IN, nameFromEmail, useAccount } from "@/components/SignIn";
import { useStore } from "@/components/Store";
import { Scenery } from "@/components/consultation/Scenery";
import { SwatchCascade, cascadeTiming } from "@/components/consultation/SwatchCascade";
import { garmentsOf, planOutfits } from "@/lib/stylist";
import type { Occasion } from "@/lib/types";

type ScenePrint = "polka" | "leopard" | "tartan" | "breton";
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
  closet: { href: "/plan", label: "Plan my whole week" },
  buy: { href: "/closet/buy", label: "Check a new piece" },
  thrift: { href: "/thrift", label: "Find it second-hand" },
};

export function StoryHome() {
  const { closet, profile, setProfile } = useStore();
  const [avatarLook] = useLook();
  const [demoBusy, setDemoBusy] = useState(false);
  const [demo, setDemo] = useState(false);
  const [account] = useAccount();
  const [step, setStep] = useState(0); // 0 = cover, 1..4 = questions, 5 = your look
  const [answers, setAnswers] = useState<Answers>({});
  const [turning, setTurning] = useState(0); // the turn now playing, 0 = none
  const turns = useRef<number[]>([]);
  const turnCount = useRef(0);

  // Change scene behind a cascade of swatch cards, as in the colour consultation.
  // A newer request wins.
  const go = (n: number) => {
    turns.current.forEach(clearTimeout);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "off";
    if (still) {
      setTurning(0);
      setStep(n);
      return;
    }
    const run = turnCount.current + 1;
    turnCount.current = run;
    const t = cascadeTiming(run);
    setTurning(run);
    turns.current = [window.setTimeout(() => setStep(n), t.swap), window.setTimeout(() => setTurning(0), t.end)];
  };

  useEffect(() => {
    const pending = turns;
    return () => pending.current.forEach(clearTimeout);
  }, []);

  async function startDemo() {
    setDemoBusy(true);
    try {
      if (!profile.personPhoto) {
        const base = ["white-tee", "black-trousers"].map((id) => closet.find((g) => g.id === id)).filter((g): g is NonNullable<typeof g> => Boolean(g));
        let photo: string;
        try {
          photo = await demoModelPhoto(base, avatarLook);
        } catch {
          photo = "/samples/sample-model.png";
        }
        await setProfile({ personPhoto: photo, personConsentAt: new Date().toISOString() });
      }
      setAnswers({ occasion: "party", temp: 14, print: "leopard", route: "closet" });
      setDemo(true);
      go(5);
    } finally {
      setDemoBusy(false);
    }
  }

  const look = useMemo(() => {
    if (step < 5 || closet.length === 0) return [];
    const best = planOutfits(closet, { occasion: answers.occasion ?? "casual", tempC: answers.temp ?? 14 }, 1)[0];
    return best ? garmentsOf(best.outfit, closet) : [];
  }, [step, closet, answers.occasion, answers.temp]);

  const q = step >= 1 && step <= 4 ? STEPS[step - 1] : null;
  const next = answers.occasion === "formal" ? { href: "/events", label: "Plan my event outfit" } : NEXT[answers.route ?? "closet"];

  return (
    <section className={`story story-step-${step}`} aria-label="Your fitting">
      <Scenery variant={step === 5 ? "quiet" : "cover"} />
      {turning > 0 && <SwatchCascade key={`turn-${turning}`} run={turning} mark="FitCheck Studio" print={answers.print} />}

      {step === 0 && (
        <div className="story-cover story-in">
          <p className="story-kicker">FitCheck Studio</p>
          <h1 className="story-title">
            <small>Wear what you</small> already <em>own.</em>
          </h1>
          <div className="story-foot">
            <button type="button" className="story-cta" onClick={() => go(1)}>
              {account ? `Get dressed, ${nameFromEmail(account.email)}` : "Get dressed"}
            </button>
            <button type="button" className="story-link story-demo" onClick={() => void startDemo()} disabled={demoBusy}>
              {demoBusy ? "Setting up the demo…" : "or try the demo in one tap"}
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
            <p className="story-count">Your look, from your closet</p>
            <h2 className="story-question">Now see it on you.</h2>
            <div className="story-final-actions">
              <Link href={next.href} className="story-cta">
                {next.label}
              </Link>
              <button type="button" className="story-link" onClick={() => go(1)}>
                Start again
              </button>
            </div>
            <ImpactStrip compact />
          </div>
          <div className="story-final-tryon">
            {look.length ? (
              <TryOnPanel garments={look} label={`Story look: ${answers.occasion ?? "casual"}`} source="stylist" autoStart={demo} />
            ) : (
              <Link href="/closet">Add clothes to your closet</Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
