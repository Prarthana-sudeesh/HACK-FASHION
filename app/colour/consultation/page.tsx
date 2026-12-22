"use client";

import { useEffect, useRef, useState } from "react";
import { Alpaca } from "@/components/consultation/Alpaca";
import { Report } from "@/components/consultation/Report";
import { ImagePicker } from "@/components/ImagePicker";
import { ApiError } from "@/lib/api";
import { classify, type Consultation } from "@/lib/consultation/classify";
import { forgetObservation, loadObservation, requestObservation, saveObservation } from "@/lib/consultation/client";
import { QUESTIONS, observeFromAnswers } from "@/lib/consultation/selfAssessment";
import { analysePhoto } from "@/lib/image";

type Step = "welcome" | "consent" | "photo" | "reading" | "questions" | "report";

const READING = ["Checking the light", "Reading your undertone", "Measuring depth and clarity", "Comparing twelve seasons"];
const MIN_SIDE = 480;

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
  const [answers, setAnswers] = useState<Record<string, number>>({});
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
    const t = setInterval(() => setStage((s) => Math.min(READING.length - 1, s + 1)), 2200);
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
      setError(e instanceof ApiError ? { message: e.message, code: e.code } : { message: "Something went wrong.", code: "ERROR" });
      setStep("photo");
    }
  }

  function finishQuestions() {
    const observation = observeFromAnswers(answers);
    if (!observation) return;
    saveObservation(observation);
    setResult(classify(observation));
    setStep("report");
  }

  function restart() {
    abort.current?.abort();
    forgetObservation();
    setSaved(null);
    setResult(null);
    setPhoto(null);
    setAnswers({});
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

  const answered = Object.keys(answers).length;
  const errorNote = error && (
    <div className="pc-note pc-note-error" role="alert">
      <p>{error.message}</p>
      {error.code === "UNAVAILABLE" && (
        <>
          <p>We won&apos;t guess your colours. You can retry, or answer a consultant&apos;s questions yourself.</p>
          <button type="button" className="pc-btn pc-btn-quiet" onClick={() => { setError(null); setStep("questions"); }}>
            Take the self-assessment
          </button>
        </>
      )}
    </div>
  );

  return (
    <div ref={top}>
      {step === "welcome" && (
        <section className="pc-hero">
          <Alpaca size={150} />
          <span className="pc-eyebrow">The Colour Atelier</span>
          <h1>
            Your colours, <em>gently</em> discovered
          </h1>
          <p className="pc-lead">A personal colour consultation inspired by Korean studios: undertone, depth, clarity and contrast, a drape test, and a wardrobe plan you can shop from.</p>
          <div className="pc-actions">
            <button type="button" className="pc-btn" onClick={() => setStep("consent")}>
              Begin with a photo
            </button>
            <button type="button" className="pc-btn pc-btn-quiet" onClick={() => setStep("questions")}>
              Answer questions instead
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
        <section className="pc-panel">
          <span className="pc-eyebrow">Before your photo</span>
          <h2>Privacy and consent</h2>
          <ul className="pc-terms">
            <li><strong>AI analysis.</strong> Your photograph will be analysed by AI: it is sent through our server to Anthropic, our AI provider, to observe your colouring.</li>
            <li><strong>Your choice.</strong> Providing a photo is voluntary. You can use the self-assessment instead.</li>
            <li><strong>No storage by us.</strong> We don&apos;t save your photo or reuse it. It stays in this page for the drape preview and is gone when you leave. Anthropic handles it under its own API data terms.</li>
            <li><strong>What we keep.</strong> Only your colour results, on this device, until you delete them.</li>
            <li><strong>Try-on is separate.</strong> If you later use try-on, you&apos;ll be asked again for that photo.</li>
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
        <section className="pc-panel">
          <span className="pc-eyebrow">Your portrait</span>
          <h2>Sit by the window</h2>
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
          {errorNote}
          <div className="pc-actions">
            <button type="button" className="pc-btn" disabled={!photo} onClick={() => void analyse()}>
              Read my colours
            </button>
            <button type="button" className="pc-btn pc-btn-quiet" onClick={withdraw}>
              Withdraw consent
            </button>
          </div>
        </section>
      )}

      {step === "reading" && (
        <section className="pc-hero" role="status" aria-live="polite">
          <Alpaca size={130} className="pc-bob" />
          <h2>{READING[stage]}…</h2>
          <div className="pc-loader" aria-hidden="true"><i /></div>
          <button type="button" className="pc-btn pc-btn-quiet" onClick={() => { abort.current?.abort(); setStep("photo"); }}>
            Cancel
          </button>
        </section>
      )}

      {step === "questions" && (
        <section className="pc-panel">
          <span className="pc-eyebrow">Self-assessment · no photo, no AI</span>
          <h2>In the consultant&apos;s chair</h2>
          <p>Use a mirror by a window. Skip anything you&apos;re unsure of; we need at least 7 answers.</p>
          {QUESTIONS.map((q, n) => (
            <fieldset key={q.id} className="pc-question">
              <legend>
                <span className="pc-eyebrow">{n + 1} of {QUESTIONS.length}</span>
                {q.prompt}
              </legend>
              {q.help && <p className="pc-fine">{q.help}</p>}
              <div className="pc-options">
                {q.options.map((option, i) => (
                  <label key={option.label}>
                    <input type="radio" name={q.id} checked={answers[q.id] === i} onChange={() => setAnswers((a) => ({ ...a, [q.id]: i }))} />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="pc-actions">
            <button type="button" className="pc-btn" disabled={!observeFromAnswers(answers)} onClick={finishQuestions}>
              See my season ({answered}/{QUESTIONS.length})
            </button>
            <button type="button" className="pc-btn pc-btn-quiet" onClick={() => setStep("welcome")}>
              Back
            </button>
          </div>
        </section>
      )}

      {step === "report" && result && <Report result={result} photo={photo} onRestart={restart} />}
    </div>
  );
}
