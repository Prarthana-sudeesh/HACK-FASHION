"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { PALETTES } from "@/data/palettes";
import { ImagePicker } from "@/components/ImagePicker";
import { useStore } from "@/components/Store";
import { EmptyState, ErrorNote, Notice, OutfitStrip, PageIntro, ScoreBar, Section, SourceTag, Spinner, Swatch, Info } from "@/components/ui";
import { api } from "@/lib/api";
import { closetColourCompatibility, closetColourMap, colourAlternatives, colourFamily, paletteFit } from "@/lib/colors";
import { analysePhoto } from "@/lib/image";
import { type ColourAnalysis, mockColourAnalysis } from "@/lib/mocks";
import { garmentsOf, planOutfits } from "@/lib/stylist";
import { AESTHETICS, type Aesthetic } from "@/lib/types";

const LIGHTING_TEXT: Record<ColourAnalysis["lighting"], string> = {
  ok: "Lighting looks fine.",
  "too-dark": "The photo is quite dark: try daylight facing a window.",
  "too-bright": "The photo is very bright or washed out: avoid direct sun or flash.",
  "colour-cast": "There's a strong colour cast (warm bulbs or a filter): try natural daylight.",
};

export default function ColourPage() {
  const { ready, closet, profile, setProfile, palette } = useStore();
  const consentId = useId();
  const [consent, setConsent] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<{ data: ColourAnalysis; source: "ai" | "mock"; fallback?: string } | null>(null);
  const [checkId, setCheckId] = useState<string>("");

  async function analyse() {
    if (!photo || !consent) return;
    setBusy(true);
    setError(null);
    try {
      const px = await analysePhoto(photo);
      try {
        const r = await api.colour({ image: photo, consent: true, avgHex: px.avgHex, brightness: px.brightness, lighting: px.verdict });
        setAnalysis({ data: r.result, source: r.source, fallback: r.fallback });
      } catch {
        setAnalysis({ data: mockColourAnalysis(px.avgHex, px.brightness, px.verdict), source: "mock", fallback: "Analysis unavailable: on-device estimate." });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't analyse that photo.");
    } finally {
      setBusy(false);
    }
  }

  const map = useMemo(() => closetColourMap(closet, palette), [closet, palette]);
  const visual = useMemo(() => (palette ? planOutfits(closet, { occasion: "casual", tempC: 14, palette }, 3) : []), [closet, palette]);
  const checked = closet.find((g) => g.id === checkId) ?? closet[0];

  if (!ready) return <Spinner label="Loading" />;

  return (
    <div>
      <PageIntro title="Colour intelligence">
        Find your palette and your colour gaps.
      </PageIntro>

      <Section title="Personal colour consultation" kicker="12 seasons · draping · try-on">
        <p>Your undertone, season, palette, jewellery, make-up and outfits, in one guided report.</p>
        <Link href="/colour/consultation" className="btn btn-primary">
          Start your consultation
        </Link>
      </Section>

      <Section title="Your palette" kicker="Quick suggestion">
        <div className="grid grid-2">
          <div className="stack">
            <h3>Option A: suggest one from a photo</h3>
            <ImagePicker label="A well-lit photo of your face" help="Daylight, no filter, minimal make-up." onPick={(p) => setPhoto(p.dataUrl)}>
              {photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="Your photo preview" className="preview" />
              )}
            </ImagePicker>
            {profile.personPhoto && !photo && (
              <button type="button" className="btn btn-ghost btn-small" onClick={() => setPhoto(profile.personPhoto ?? null)}>
                Use my try-on photo
              </button>
            )}
            <label htmlFor={consentId} className="consent">
              <input id={consentId} type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>I&apos;m 18+, this is me, and I agree to AI analysing it.</span>
            </label>
            <button type="button" className="btn btn-primary" disabled={!photo || !consent || busy} onClick={() => void analyse()}>
              Suggest my palette
            </button>
            {busy && <Spinner label="Checking lighting and colours" />}
            {error && <ErrorNote>{error}</ErrorNote>}
            {analysis && (
              <div className="stack">
                <p className="row">
                  <SourceTag source={analysis.source} fallback={analysis.fallback} />
                  <strong>Suggestion: {PALETTES.find((p) => p.id === analysis.data.paletteId)?.name}</strong>
                  <span className="muted small">({Math.round(analysis.data.confidence * 100)}% confidence)</span>
                </p>
                <Notice tone={analysis.data.lighting === "ok" ? "ok" : "warn"}>{LIGHTING_TEXT[analysis.data.lighting]}</Notice>
                <p className="small">
                  Undertone {analysis.data.undertone} · depth {analysis.data.depth} · contrast {analysis.data.contrast}. {analysis.data.notes}
                </p>
                <button
                  type="button"
                  className="btn"
                  onClick={() => void setProfile({ paletteId: analysis.data.paletteId, paletteSource: analysis.source })}
                >
                  Use this palette
                </button>
              </div>
            )}
            <Info label="Limits">
              Colour analysis is a styling convention, not science. Camera, light, screen and make-up all shift colours, so treat the result as a
              suggestion and choose what you love. Your photo isn&apos;t stored on our server.
            </Info>
          </div>
          <div className="stack">
            <h3>Option B: pick one yourself</h3>
            {PALETTES.map((p) => (
              <button key={p.id} type="button" className="garment-card" aria-pressed={profile.paletteId === p.id} onClick={() => void setProfile({ paletteId: p.id, paletteSource: "manual" })}>
                <span className="garment-name">
                  {p.name} {profile.paletteId === p.id && <span className="tag tag-stage">yours</span>}
                </span>
                <span className="muted small">{p.description}</span>
                <span className="row" aria-hidden="true">
                  {p.colors.map((c) => (
                    <span key={c.hex} className="swatch-dot" style={{ background: c.hex, width: 18, height: 18 }} />
                  ))}
                </span>
              </button>
            ))}
            {profile.paletteId && (
              <button type="button" className="btn btn-ghost btn-small" onClick={() => void setProfile({ paletteId: undefined, paletteSource: undefined, usePaletteInPlanner: false })}>
                Clear my palette
              </button>
            )}
          </div>
        </div>
      </Section>

      <section className="card" id="styles">
        <p className="kicker">Style preferences</p>
        <h2>Your aesthetics</h2>
        <div className="chips" role="group" aria-label="Your aesthetics">
          {AESTHETICS.map((a) => (
            <button
              key={a}
              type="button"
              className="chip"
              aria-pressed={profile.aesthetics.includes(a)}
              onClick={() =>
                void setProfile({ aesthetics: profile.aesthetics.includes(a) ? profile.aesthetics.filter((x) => x !== a) : [...profile.aesthetics, a as Aesthetic] })
              }
            >
              {a}
            </button>
          ))}
        </div>
      </section>

      <Section title="Closet colour map" kicker="Dominant colours and gaps">
        {closet.length === 0 ? (
          <EmptyState title="No pieces yet" />
        ) : (
          <div className="grid grid-2">
            <div className="bars">
              {map.families.map((f) => (
                <div key={f.family} className="bar-row">
                  <span>{f.family}</span>
                  <div className="bar-track" role="img" aria-label={`${f.family}: ${f.count} pieces`}>
                    {f.swatches.map((s, i) => (
                      <span key={`${s}-${i}`} className="bar-seg" style={{ background: s, width: `${(100 / closet.length) * (f.count / f.swatches.length)}%` }} />
                    ))}
                  </div>
                  <span className="mono">{Math.round(f.share * 100)}%</span>
                </div>
              ))}
            </div>
            <div className="stack small">
              <p>
                <strong>Missing colour families:</strong> {map.missingFamilies.length ? map.missingFamilies.join(", ") : "none"}.
              </p>
              {palette ? (
                <>
                  <p>
                    <strong>{palette.name} colours you don&apos;t own yet:</strong>
                  </p>
                  <div className="swatches">
                    {map.paletteGaps.map((c) => (
                      <Link key={c.hex} href={`/thrift?q=${encodeURIComponent(`${c.name} top`)}&category=top&color=${encodeURIComponent(c.hex)}`} title={`Find a ${c.name} piece`}>
                        <Swatch hex={c.hex} name={c.name} />
                      </Link>
                    ))}
                    {map.paletteGaps.length === 0 && <span className="ok">You own every palette colour.</span>}
                  </div>
                </>
              ) : (
                <p className="muted">Set a palette to see which of its colours you&apos;re missing.</p>
              )}
            </div>
          </div>
        )}
      </Section>

      {palette && (
        <Section title={`Palette visualiser: ${palette.name}`} kicker="Combinations from your closet">
          <div className="swatches" style={{ marginBottom: 12 }}>
            {palette.colors.map((c) => (
              <Swatch key={c.hex} hex={c.hex} name={c.name} highlight={closet.some((g) => paletteFit(g.colorHex, palette).nearest.hex === c.hex && paletteFit(g.colorHex, palette).score >= 0.7)} />
            ))}
          </div>
          {visual.length === 0 ? (
            <EmptyState title="No complete outfits yet" />
          ) : (
            <div className="grid grid-3">
              {visual.map((v) => {
                const gs = garmentsOf(v.outfit, closet);
                const pf = v.factors.find((f) => f.key === "palette");
                return (
                  <div key={gs.map((g) => g.id).join()} className="stack">
                    <OutfitStrip garments={gs} size={56} />
                    {pf && <ScoreBar label="Palette fit" value={pf.score * 100} />}
                    <p className="muted small">{pf?.reason}</p>
                  </div>
                );
              })}
            </div>
          )}
          <p className="small">
            <Link href="/stylist">Use your palette in the daily stylist →</Link>
          </p>
        </Section>
      )}

      {checked && (
        <Section title="Colour compatibility" kicker="Check any piece">
          <label htmlFor="check" className="row">
            <span>Piece</span>
            <select id="check" value={checked.id} onChange={(e) => setCheckId(e.target.value)}>
              {closet.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-2" style={{ marginTop: 12 }}>
            <div className="stack">
              {(() => {
                const c = closetColourCompatibility(checked, closet);
                return (
                  <>
                    <p className="row">
                      <Swatch hex={checked.colorHex} name={checked.colorName} /> <span className="muted small">family: {colourFamily(checked.colorHex)}</span>
                    </p>
                    <ScoreBar label="Works with the rest of your closet" value={c.score * 100} />
                    <p className="small muted">{c.reason}</p>
                    {c.goesWith.length > 0 && <OutfitStrip garments={c.goesWith.slice(0, 6)} size={52} />}
                  </>
                );
              })()}
            </div>
            <div className="stack">
              {palette ? (
                <>
                  <ScoreBar label={`Fit with ${palette.name}`} value={paletteFit(checked.colorHex, palette).score * 100} />
                  <p className="small muted">{paletteFit(checked.colorHex, palette).reason}.</p>
                  <p className="small">
                    <strong>Colour alternatives</strong> that keep the look but suit your palette:
                  </p>
                  <ul className="small">
                    {colourAlternatives(checked.colorHex, palette).map((a) => (
                      <li key={a.hex}>
                        <Swatch hex={a.hex} name={a.name} size={14} /> <span className="muted">{a.why}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="muted small">Set a palette to see palette fit and colour alternatives.</p>
              )}
            </div>
          </div>
        </Section>
      )}
    </div>
  );
}
