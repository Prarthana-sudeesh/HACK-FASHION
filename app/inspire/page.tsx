"use client";

import Link from "next/link";
import { useState } from "react";
import { SAMPLE_BREAKDOWNS, SAMPLE_INSPIRATION } from "@/data/sampleCloset";
import { ImagePicker, type PickedImage } from "@/components/ImagePicker";
import { RecreatePanel } from "@/components/RecreatePanel";
import { useStore } from "@/components/Store";
import { EmptyState, ErrorNote, Notice, PageIntro, Section, SourceTag, Spinner, Swatch } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import { detectPalette, thumbnail } from "@/lib/image";
import { type Translation, mockBreakdown, mockTranslate } from "@/lib/mocks";
import { AESTHETICS, type Aesthetic, type InspirationBreakdown } from "@/lib/types";

type Mode = "recreate" | "translate" | "mine";

export default function InspirePage() {
  const { profile, palette, saveInspiration, inspirations } = useStore();
  const [image, setImage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bd, setBd] = useState<{ data: InspirationBreakdown; source: "ai" | "mock"; fallback?: string } | null>(null);
  const [mode, setMode] = useState<Mode>("recreate");
  const [target, setTarget] = useState<Aesthetic>("minimalist");
  const [tr, setTr] = useState<{ data: Translation; source: "ai" | "mock"; fallback?: string; kind: Mode } | null>(null);
  const [trBusy, setTrBusy] = useState(false);

  async function analyse(p: PickedImage) {
    setImage(p.dataUrl);
    setBusy(true);
    setError(null);
    setBd(null);
    setTr(null);
    setMode("recreate");
    try {
      const colours = await detectPalette(p.dataUrl);
      const sample = p.sampleId ? SAMPLE_BREAKDOWNS[p.sampleId] : undefined;
      let result: { data: InspirationBreakdown; source: "ai" | "mock"; fallback?: string };
      try {
        const r = await api.breakdown(p.dataUrl, colours);
        result = r.source === "mock" && sample ? { data: sample, source: "mock", fallback: r.fallback } : { data: r.result, source: r.source, fallback: r.fallback };
      } catch (e) {
        if (e instanceof ApiError && e.code === "PASSCODE_REQUIRED") throw e;
        result = { data: sample ?? mockBreakdown(colours), source: "mock", fallback: "Analysis service unavailable: mock breakdown." };
      }
      setBd(result);
      await saveInspiration({ id: crypto.randomUUID(), thumb: await thumbnail(p.dataUrl), breakdown: result.data, createdAt: new Date().toISOString() });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't analyse that image.");
    } finally {
      setBusy(false);
    }
  }

  async function translate(kind: Mode) {
    if (!bd) return;
    setMode(kind);
    if (kind === "recreate") return;
    setTrBusy(true);
    const aesthetic: Aesthetic = kind === "mine" ? (profile.aesthetics[0] ?? bd.data.aesthetic) : target;
    const colours = kind === "mine" && palette ? palette.colors.map((c) => c.hex) : [];
    try {
      const r = await api.translate(bd.data.pieces, aesthetic, colours, profile.aesthetics);
      setTr({ data: r.result, source: r.source, fallback: r.fallback, kind });
    } catch {
      setTr({ data: mockTranslate(bd.data.pieces, aesthetic, colours), source: "mock", fallback: "Translator unavailable: mock result.", kind });
    } finally {
      setTrBusy(false);
    }
  }

  return (
    <div>
      <PageIntro title="Pinterest to reality">
        Upload an inspiration screenshot. We break the outfit down, rebuild it from your closet, list what&apos;s missing, and you try the result on yourself.
      </PageIntro>

      <Section title="1. Your inspiration" kicker="Upload">
        <Notice>
          Upload images you saved yourself (we never scrape any site). We only analyse the clothes: the person in an inspiration image is never used for
          try-on, and the image stays on this device.
        </Notice>
        <ImagePicker label="Upload an inspiration screenshot" samples={SAMPLE_INSPIRATION} onPick={(p) => void analyse(p)} />
        {busy && <Spinner label="Breaking down the outfit" />}
        {error && <ErrorNote>{error}</ErrorNote>}
        {!image && inspirations.length > 0 && (
          <div className="stack">
            <p className="muted small">Recent inspiration (on this device):</p>
            <div className="strip">
              {inspirations.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="sample-btn"
                  onClick={() => {
                    setImage(s.thumb);
                    setBd({ data: s.breakdown, source: s.breakdown.source });
                    setTr(null);
                    setMode("recreate");
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.thumb} alt="" width={44} height={50} />
                  <span>{s.breakdown.aesthetic}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </Section>

      {bd && (
        <Section title="2. Outfit breakdown" kicker="AI outfit breakdown" actions={<SourceTag source={bd.source} fallback={bd.fallback} />}>
          <div className="grid grid-2">
            {image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="Your inspiration (stays on this device)" className="preview" />
            )}
            <div className="stack">
              <p>
                <span className="tag tag-stage">{bd.data.aesthetic}</span> {bd.data.aestheticNotes}
              </p>
              {bd.fallback && <p className="muted small">{bd.fallback}</p>}
              <ul>
                {bd.data.pieces.map((p, i) => (
                  <li key={`${p.description}-${i}`}>
                    <Swatch hex={p.colorHex} name={p.description} size={14} />{" "}
                    <span className="muted small">
                      · {p.category} · {p.pattern} · {p.silhouette}
                    </span>
                  </li>
                ))}
              </ul>
              {bd.data.accessories.length > 0 && <p className="small">Accessories: {bd.data.accessories.join(", ")}</p>}
              <div className="swatches" aria-label="Palette">
                {bd.data.palette.map((c) => (
                  <Swatch key={c.hex} hex={c.hex} name={c.name} />
                ))}
              </div>
            </div>
          </div>
        </Section>
      )}

      {bd && (
        <Section title="3. Make it yours" kicker="Recreate · translate · personalise">
          <div className="segmented" role="group" aria-label="Mode">
            <button type="button" className="chip" aria-pressed={mode === "recreate"} onClick={() => void translate("recreate")}>
              Recreate with my closet
            </button>
            <button type="button" className="chip" aria-pressed={mode === "translate"} onClick={() => void translate("translate")}>
              Aesthetic translator
            </button>
            <button type="button" className="chip" aria-pressed={mode === "mine"} onClick={() => void translate("mine")}>
              Make it mine
            </button>
          </div>
          <hr />
          {mode === "recreate" && <RecreatePanel pieces={bd.data.pieces} label={`Inspired: ${bd.data.aesthetic} look`} source="inspire" />}

          {mode === "translate" && (
            <div className="stack">
              <div className="row">
                <label htmlFor="target">Translate into</label>
                <select id="target" value={target} onChange={(e) => setTarget(e.target.value as Aesthetic)}>
                  {AESTHETICS.filter((a) => a !== bd.data.aesthetic).map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
                <button type="button" className="btn btn-primary" onClick={() => void translate("translate")}>
                  Translate
                </button>
              </div>
              {trBusy && <Spinner label="Translating the look" />}
              {tr?.kind === "translate" && !trBusy && <TranslationView tr={tr} />}
            </div>
          )}

          {mode === "mine" && (
            <div className="stack">
              {!palette && profile.aesthetics.length === 0 ? (
                <EmptyState title="Tell us your style first" action={<Link className="btn btn-primary" href="/colour#styles">Set palette and styles</Link>}>
                  Make It Mine adapts the look to your saved style preferences and colour palette.
                </EmptyState>
              ) : (
                <>
                  <p className="muted small">
                    Adapting to {profile.aesthetics.length ? profile.aesthetics.join(", ") : bd.data.aesthetic}
                    {palette ? ` in your ${palette.name} palette` : ""}.
                  </p>
                  {trBusy && <Spinner label="Personalising the look" />}
                  {tr?.kind === "mine" && !trBusy && <TranslationView tr={tr} />}
                </>
              )}
            </div>
          )}
        </Section>
      )}
    </div>
  );
}

function TranslationView({ tr }: { tr: { data: Translation; source: "ai" | "mock"; fallback?: string; kind: Mode } }) {
  return (
    <div className="stack">
      <p className="row">
        <SourceTag source={tr.source} fallback={tr.fallback} /> {tr.data.summary}
      </p>
      {tr.data.keep.length > 0 && <p className="small muted">Kept: {tr.data.keep.join(" · ")}</p>}
      <RecreatePanel pieces={tr.data.pieces} label={tr.kind === "mine" ? "Made mine" : "Translated look"} source="inspire" />
    </div>
  );
}
