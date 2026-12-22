"use client";

import { useEffect, useRef, useState } from "react";
import { Alpaca } from "@/components/consultation/Alpaca";
import { AudioToggle } from "@/components/consultation/AudioToggle";
import { Report } from "@/components/consultation/Report";
import { Sparkles } from "@/components/consultation/Sparkles";
import { ImagePicker } from "@/components/ImagePicker";
import { ApiError } from "@/lib/api";
import { classify, type Consultation } from "@/lib/consultation/classify";
import { forgetObservation, loadObservation, requestObservation, saveObservation } from "@/lib/consultation/client";
import { analysePhoto } from "@/lib/image";

type Step = "welcome" | "consent" | "photo" | "reading" | "report";
const JOURNEY: { id: Step; label: string }[] = [
  { id: "consent", label: "Consent" },
  { id: "photo", label: "Portrait" },
  { id: "reading", label: "Analysis" },
  { id: "report", label: "Report" },
];

function Journey({ step }: { step: Step }) {
  const current = JOURNEY.findIndex((j) => j.id === step);
  return (
    <ol className="pc-journey" aria-label="Consultation progress">
      {JOURNEY.map((j, i) => (
        <li key={j.id} className={i < current ? "done" : i === current ? "now" : ""} aria-current={i === current ? "step" : undefined}>
          <span>{String(i + 1).padStart(2, "0")}</span>
          {j.label}
        </li>
      ))}
    </ol>
  );
}

const READING = ["Checking the light", "Reading your undertone", "Measuring depth and clarity", "Matching one of twelve seasons", "Building your palette"];
const MIN_SIDE = 480;
const RIBBON = ["#f3e3a0", "#f08070", "#9fd3a8", "#5cc4c4", "#4a6b8f", "#c8b6e2", "#36454f", "#c8102e", "#6d1a2a", "#c19a6b"];

const LIGHT_WARNING = {
  "too-dark": "This photo looks quite dark. Daylight by a window will be more accurate.",
  "too-bright": "This photo looks washed out. Avoid direct sun and flash.",
  "colour-cast": "There seems to be a strong colour cast. Warm bulbs and filters can change your result.",
} as const;

function sizeOf(src: string): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(Math.min(img.naturalWidth, img.naturalHeight));
    img.onerror = () => resolve(0);
    img.src = src;
  });
}

export default function ConsultationPage() {
  const [step, setStep] = useState<Step>("welcome");
  const [consent, setConsent] = useState(false);
  const [adult, setAdult] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; code: string } | null>(null);
  const [result, setResult] = useState<Consultation | null>(null);
  const [saved, setSaved] = useState<Consultation | null>(null);
  const [stage, setStage] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const o = loadObservation();
    if (o) setSaved(classify(o));
    return () => abort.current?.abort();
  }, []);

  useEffect(() => {
    if (step !== "welcome") top.current?.scrollIntoView({ block: "start" });
  }, [step]);

  useEffect(() => {
    if (step !== "reading") return;
    setStage(0);
    const t = setInterval(() => setStage((s) => Math.min(READING.length - 1, s + 1)), 2000);
    return () => clearInterval(t);
  }, [step]);

  async function pick(dataUrl: string) {
    setError(null);
    setWarning(null);
    if ((await sizeOf(dataUrl)) < MIN_SIDE) {
      setPhoto(null);
      setError({ code: "UNSUITABLE", message: `That photo is too small to read colour reliably. Use one at least ${MIN_SIDE}px wide.` });
      return;
    }
    const { verdict } = await analysePhoto(dataUrl);
    setWarning(verdict === "ok" ? null : LIGHT_WARNING[verdict]);
    setPhoto(dataUrl);
  }

  async function analyse() {
    if (!photo || !consent || !adult) return;
    setError(null);
    setStep("reading");
    abort.current = new AbortController();
    try {
      const { verdict } = await analysePhoto(photo);
      const observation = await requestObservation(photo, verdict, abort.current.signal);
      if (abort.current.signal.aborted) return;
      saveObservation(observation);
      setResult(classify(observation));
      setStep("report");
    } catch (e) {
      if (abort.current.signal.aborted) return;
      setError(e instanceof ApiError ? { message: e.message, code: e.code } : { message: "Something went wrong. Please try again.", code: "ERROR" });
      setStep("photo");
    }
  }

  function restart() {
    abort.current?.abort();
    forgetObservation();
    setSaved(null);
    setResult(null);
    setPhoto(null);
    setConsent(false);
    setAdult(false);
    setError(null);
    setWarning(null);
    setStep("welcome");
  }

  function withdraw() {
    setPhoto(null);
    setConsent(false);
    setAdult(false);
    setError(null);
    setWarning(null);
    setStep("welcome");
  }

  return (
    <div ref={top} className="pc-stage">
      <div className="pc-topbar">
        <span className="pc-brand">Color Analysis</span>
        <AudioToggle />
      </div>
      {step !== "welcome" && <Journey step={step} />}
      {step === "welcome" && (
        <section className="pc-hero">
          <Sparkles />
          <div className="pc-hero-art">
            <Alpaca size={170} className="pc-float" />
            <div className="pc-ribbon" aria-hidden="true">
              <div>
                {[...RIBBON, ...RIBBON].map((hex, i) => (
                  <span key={i} style={{ background: hex }} />
                ))}
              </div>
            </div>
          </div>
          <span className="pc-eyebrow">AI Color Consultation</span>
          <h1 className="pc-reveal">
            <span style={{ animationDelay: "0.1s" }}>Know your colours.</span>
            <em style={{ animationDelay: "0.45s" }}>Dress like it.</em>
          </h1>
          <p className="pc-lead">Upload one daylight portrait. Our AI reads your undertone, depth, clarity and contrast, then builds your season, palette, jewellery and make-up in one report.</p>
          <div className="pc-actions">
            <button type="button" className="pc-btn" onClick={() => setStep("consent")}>
              Start with a photo
            </button>
            {saved && (
              <button type="button" className="pc-btn pc-btn-quiet" onClick={() => { setResult(saved); setStep("report"); }}>
                Open my last report
              </button>
            )}
          </div>
        </section>
      )}

      {step === "consent" && (
        <section className="pc-panel pc-atelier">
          <span className="pc-eyebrow">The appointment · privacy</span>
          <h2>Privacy and consent</h2>
          <ul className="pc-terms">
            <li><strong>AI analysis.</strong> Your photograph is analysed by AI. It is sent through our server to Anthropic, our AI provider, to observe your colouring.</li>
            <li><strong>Voluntary.</strong> Providing a photo is your choice. Nothing is analysed until you press the button below.</li>
            <li><strong>Not stored by us.</strong> We don&apos;t save or reuse your photo. It stays on this page for the drape preview and is cleared when you leave. Anthropic processes it under its own API data terms.</li>
            <li><strong>What we keep.</strong> Only your colour results, on this device, until you delete them.</li>
            <li><strong>Try-on is separate.</strong> Using try-on later asks for your photo again.</li>
          </ul>
          <label className="pc-check">
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
            <span>I am 18 or over and the photo is of me.</span>
          </label>
          <label className="pc-check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>I consent to my photo being processed by AI for this colour analysis.</span>
          </label>
          <div className="pc-actions">
            <button type="button" className="pc-btn" disabled={!consent || !adult} onClick={() => setStep("photo")}>
              I agree, continue
            </button>
            <button type="button" className="pc-btn pc-btn-quiet" onClick={() => setStep("welcome")}>
              Back
            </button>
          </div>
        </section>
      )}

      {step === "photo" && consent && adult && (
        <section className="pc-panel pc-atelier">
          <span className="pc-eyebrow">The portrait</span>
          <h2>Sit by a window</h2>
          <p className="pc-lead pc-lead-sm">Soft daylight, a plain background and a relaxed face give the most faithful reading.</p>
          <ul className="pc-guide">
            <li>Soft daylight</li>
            <li>No filter</li>
            <li>Bare or light make-up</li>
            <li>Face fully visible</li>
          </ul>
          <ImagePicker label="Add your portrait" help="Front-facing, head and shoulders." onPick={(p) => void pick(p.dataUrl)}>
            {photo && (
              <div className="pc-arch pc-arch-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="Your portrait preview" />
              </div>
            )}
          </ImagePicker>
          {warning && <p className="pc-note" role="status">{warning}</p>}
          {error && (
            <div className="pc-note pc-note-error" role="alert">
              <p>{error.message}</p>
            </div>
          )}
          <div className="pc-actions">
            <button type="button" className="pc-btn" disabled={!photo} onClick={() => void analyse()}>
              Analyse my colouring
            </button>
            <button type="button" className="pc-btn pc-btn-quiet" onClick={withdraw}>
              Withdraw consent
            </button>
          </div>
        </section>
      )}

      {step === "reading" && (
        <section className="pc-hero pc-reading pc-atelier" role="status" aria-live="polite">
          {photo && (
            <div className="pc-scan" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="" />
              <i />
            </div>
          )}
          <Alpaca size={96} className="pc-bob" />
          <h2>{READING[stage]}…</h2>
          <div className="pc-loader" aria-hidden="true"><i /></div>
          <button type="button" className="pc-btn pc-btn-quiet" onClick={() => { abort.current?.abort(); setStep("photo"); }}>
            Cancel
          </button>
        </section>
      )}

      {step === "report" && result && <Report result={result} photo={photo} onRestart={restart} />}
    </div>
  );
}
