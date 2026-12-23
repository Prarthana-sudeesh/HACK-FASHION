"use client";

import { useCallback, useEffect, useId, useMemo, useState, useRef } from "react";
import { ApiError, api } from "@/lib/api";
import { toSendable } from "@/lib/image";
import { tryOnSequence } from "@/lib/stylist";
import { CACHE_TTL_MS, hashString, planTryOn, stepKey } from "@/lib/tryon";
import type { Garment, LookbookEntry } from "@/lib/types";
import { ImagePicker } from "./ImagePicker";
import { useStore } from "./Store";
import { avatarBoothShots, Avatar3D } from "./Avatar3D";
import { AvatarControls, useLook } from "./DressUpAvatar";
import { PoseTips, TryOnStudio } from "./TryOnStudio";
import { ErrorNote, Notice, OutfitStrip, Spinner } from "./ui";

const personImageIds = new Map<string, { id: string; expires: number }>();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function waitForResult(id: string): Promise<{ resultUrl: string | null; mock: boolean }> {
  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline) {
    const s = await api.tryOnStatus(id);
    if (s.status === "success") return { resultUrl: s.resultUrl, mock: s.mock };
    if (s.status === "failed") throw new ApiError(s.message ?? "The try-on didn't work (no credit used).", 422, "TRYON_FAILED");
    await sleep(2500);
  }
  throw new ApiError("The try-on is taking too long. Try again in a minute: finished steps are saved.", 504, "TIMEOUT");
}

export function TryOnPanel({ garments, label, source, autoStart = false }: { garments: Garment[]; label: string; source: LookbookEntry["source"]; autoStart?: boolean }) {
  const { profile, setProfile, status, tryonCache, putCache, addLookbook, logWear } = useStore();
  const consentId = useId();
  const [consent, setConsent] = useState(false);
  const [draftPhoto, setDraftPhoto] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "running" | "done" | "error">("idle");
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ url: string | null; mock: boolean } | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [replay, setReplay] = useState(0);
  const [avatarLook] = useLook();

  const mock = status?.tryon !== "live";
  const sequence = useMemo(() => tryOnSequence(garments), [garments]);
  const boothShots = useCallback(() => avatarBoothShots(sequence, avatarLook), [sequence, avatarLook]);
  const skipped = garments.filter((g) => !sequence.includes(g));
  const photo = profile.personPhoto;
  const personKey = useMemo(() => (photo ? hashString(photo) : ""), [photo]);
  const plan = planTryOn(personKey, sequence, tryonCache, mock);
  const seqKey = sequence.map((g) => g.id).join(",");

  useEffect(() => {
    setPhase("idle");
    setResult(null);
    setSaved(false);
    setError(null);
  }, [seqKey]);

  // One-tap demo: start as soon as there's a photo and an outfit.
  const autoRan = useRef(false);
  useEffect(() => {
    if (!autoStart || autoRan.current || !photo || sequence.length === 0 || phase !== "idle") return;
    autoRan.current = true;
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, photo, seqKey, phase]);

  useEffect(() => {
    if (mock || !photo) return;
    api.credits().then((c) => setCredits(c.credits), () => setCredits(null));
  }, [mock, photo, phase]);

  async function savePhoto() {
    if (!draftPhoto || !consent) return;
    await setProfile({ personPhoto: draftPhoto, personConsentAt: new Date().toISOString() });
    setDraftPhoto(null);
  }

  async function useMannequin() {
    const img = await toSendable("/samples/sample-model.png");
    await setProfile({ personPhoto: img, personConsentAt: new Date().toISOString() });
  }

  async function run() {
    if (!photo || sequence.length === 0) return;
    setPhase("running");
    setError(null);
    setSaved(false);
    const ids = sequence.map((g) => g.id);
    try {
      let prevId = plan.cachedSteps > 0 ? tryonCache[stepKey(personKey, ids, plan.cachedSteps)].tryOnId : undefined;
      let last = plan.cachedSteps > 0 ? tryonCache[stepKey(personKey, ids, plan.cachedSteps)] : undefined;
      let finalUrl: string | null = last?.resultUrl ?? null;
      let finalMock = last?.mock ?? mock;
      for (let k = plan.cachedSteps + 1; k <= sequence.length; k++) {
        setStep(k);
        const g = sequence[k - 1];
        const cachedPerson = personImageIds.get(personKey);
        const person =
          prevId !== undefined
            ? { previousTryOnId: prevId }
            : cachedPerson && cachedPerson.expires > Date.now()
              ? { imageId: cachedPerson.id }
              : { photo };
        const started = await api.startTryOn({ person, garment: { image: await toSendable(g.image) }, title: g.name, consent: true });
        if (started.personImageId) personImageIds.set(personKey, { id: started.personImageId, expires: Date.now() + 23 * 3_600_000 });
        const done = await waitForResult(started.id);
        await putCache(stepKey(personKey, ids, k), {
          tryOnId: started.id,
          resultUrl: done.resultUrl,
          mock: done.mock,
          expiresAt: new Date(Date.now() + CACHE_TTL_MS).toISOString(),
        });
        prevId = started.id;
        finalUrl = done.resultUrl;
        finalMock = done.mock;
      }
      setResult({ url: finalUrl, mock: finalMock });
      setPhase("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "The try-on failed.");
      setPhase("error");
    }
  }

  async function save() {
    await addLookbook({
      id: crypto.randomUUID(),
      label,
      garmentIds: garments.map((g) => g.id),
      resultUrl: result?.url ?? undefined,
      expiresAt: result?.url ? new Date(Date.now() + CACHE_TTL_MS).toISOString() : undefined,
      mock: result?.mock,
      createdAt: new Date().toISOString(),
      source,
    });
    setSaved(true);
  }

  if (sequence.length === 0) {
    return <Notice>Nothing to try on here: try-on renders tops, bottoms, dresses and outerwear (not shoes or accessories).</Notice>;
  }

  return (
    <div className="tryon" aria-live="polite">
      <h3 className="tryon-title">See it on me</h3>
      {!photo ? (
        <div className="stack">
          <ImagePicker label="Add a photo of yourself" help="Full body, facing the camera." onPick={(p) => setDraftPhoto(p.dataUrl)}>
            {draftPhoto && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={draftPhoto} alt="Your photo preview" className="preview" />
            )}
          </ImagePicker>
          <PoseTips />
          <label htmlFor={consentId} className="consent">
            <input id={consentId} type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>
              I&apos;m 18+, this is me, and I agree to Clothsy AI processing it for try-on.
            </span>
          </label>
          <div className="row">
            <button type="button" className="btn btn-primary" disabled={!draftPhoto || !consent} onClick={() => void savePhoto()}>
              Save my photo
            </button>
            {mock && (
              <button type="button" className="btn" onClick={() => void useMannequin()}>
                Use the dress-up character
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="stack">
          <OutfitStrip garments={sequence} size={60} />
          {skipped.length > 0 && <p className="muted small">Not rendered by try-on: {skipped.map((g) => g.name).join(", ")}.</p>}
          <p className="cost">
            {mock ? (
              <>Mock mode: no credits used.</>
            ) : plan.cost === 0 ? (
              <>All {plan.totalSteps} layers are cached: 0 credits.</>
            ) : (
              <>
                Uses <strong>{plan.cost}</strong> credit{plan.cost === 1 ? "" : "s"} (one per layer
                {plan.cachedSteps ? `, ${plan.cachedSteps} reused from cache` : ""}){credits !== null ? `. Balance: ${credits}` : ""}.
              </>
            )}
          </p>
          {phase !== "running" && (
            <div className="row">
              <button type="button" className="btn btn-primary" onClick={() => void run()}>
                {phase === "done" ? "Run again" : mock ? "Try it on (mock)" : `Try it on (${plan.cost} credit${plan.cost === 1 ? "" : "s"})`}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => void setProfile({ personPhoto: undefined, personConsentAt: undefined })}>
                Change my photo
              </button>
            </div>
          )}
          {phase === "running" && <Spinner label={`Layer ${step} of ${sequence.length}: ${sequence[step - 1]?.name ?? ""}`} />}
          {phase === "error" && error && <ErrorNote onRetry={() => void run()}>{error} Finished layers are cached, so a retry continues from there.</ErrorNote>}
          {phase === "done" && result && (
            <div className="result">
              {result.url ? (
                <TryOnStudio
                  src={result.url}
                  alt={`AI-generated try-on: ${label}`}
                  caption={
                    <>
                      <span className="tag tag-ai">AI-generated</span> Result link expires in 24 h.
                    </>
                  }
                />
              ) : (
                <TryOnStudio
                  art={<Avatar3D garments={sequence} label={label} play={replay} />}
                  boothShots={boothShots}
                  alt={`Dress-up preview: ${label}`}
                  extra={
                    <>
                      <p className="label-mono">Character</p>
                      <AvatarControls onReplay={() => setReplay((r) => r + 1)} />
                    </>
                  }
                  caption={
                    <>
                      <span className="tag tag-mock">Mock preview</span> Real try-on uses your photo once a key is added.
                    </>
                  }
                />
              )}
              <div className="row">
                <button type="button" className="btn" disabled={saved} onClick={() => void save()}>
                  {saved ? "Saved to lookbook" : "Save to lookbook"}
                </button>
                {garments.every((g) => !g.id.startsWith("candidate")) && (
                  <button type="button" className="btn btn-ghost" onClick={() => void logWear(garments.map((g) => g.id))}>
                    I wore this today
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
