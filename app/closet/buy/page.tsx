"use client";

import { bumpImpact } from "@/lib/impact";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SAMPLE_PRODUCTS, SAMPLE_PRODUCT_TAGS } from "@/data/sampleCloset";
import { GarmentCard } from "@/components/GarmentCard";
import { ImagePicker, type PickedImage } from "@/components/ImagePicker";
import { useStore } from "@/components/Store";
import { TagEditor } from "@/components/TagEditor";
import { TryOnPanel } from "@/components/TryOnPanel";
import { ErrorNote, Notice, OutfitStrip, PageIntro, ScoreBar, Section, SourceTag, Spinner, money } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import { closetColourCompatibility, paletteFit } from "@/lib/colors";
import { compatibilityReport, projectedCostPerWear } from "@/lib/compatibility";
import { detectColour } from "@/lib/image";
import { mockTags } from "@/lib/mocks";
import type { Garment, GarmentTags } from "@/lib/types";

interface Candidate {
  image: string;
  tags: GarmentTags;
  source: "ai" | "mock";
  fallback?: string;
  price: string;
  perMonth: number;
  months: number;
}

export default function BuyPage() {
  const { ready, closet, palette, profile, addGarment } = useStore();
  const [cand, setCand] = useState<Candidate | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pick, setPick] = useState(0);
  const [added, setAdded] = useState(false);

  async function onPick(p: PickedImage) {
    setBusy(true);
    setError(null);
    setAdded(false);
    setPick(0);
    try {
      const colour = await detectColour(p.dataUrl);
      const sample = p.sampleId ? SAMPLE_PRODUCT_TAGS[p.sampleId] : undefined;
      let tags: GarmentTags = sample ?? mockTags(colour, p.name);
      let source: "ai" | "mock" = "mock";
      let fallback: string | undefined;
      try {
        const r = await api.tag(p.dataUrl, colour, p.name);
        // In mock mode the hand-tagged sample beats the generic mock.
        if (r.source === "ai" || !sample) tags = r.result;
        source = r.source;
        fallback = r.fallback;
      } catch (e) {
        if (e instanceof ApiError && e.code === "PASSCODE_REQUIRED") throw e;
        fallback = "Tagger unavailable: using on-device colour detection.";
      }
      const samplePrice = SAMPLE_PRODUCTS.find((s) => s.id === p.sampleId)?.price;
      setCand({ image: p.dataUrl, tags, source, fallback, price: samplePrice ? String(samplePrice) : "", perMonth: 4, months: 12 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that product photo.");
    } finally {
      setBusy(false);
    }
  }

  const candidate: Garment | null = useMemo(
    () =>
      cand
        ? {
            ...cand.tags,
            id: "candidate-item",
            image: cand.image,
            wears: 0,
            createdAt: new Date().toISOString(),
            tagSource: cand.source === "ai" ? "ai" : "mock",
            price: Number(cand.price) || undefined,
          }
        : null,
    [cand],
  );
  const report = useMemo(() => (candidate ? compatibilityReport(candidate, closet) : null), [candidate, closet]);
  const colour = candidate ? closetColourCompatibility(candidate, closet) : null;
  const fit = candidate && palette ? paletteFit(candidate.colorHex, palette) : null;
  const price = Number(cand?.price ?? 0);
  const cpw = cand && price > 0 ? projectedCostPerWear(price, cand.perMonth, cand.months) : null;
  const example = report?.exampleOutfits[pick];

  if (!ready) return <Spinner label="Opening your closet" />;

  return (
    <div>
      <PageIntro title="Should I buy this?">
        Check a piece against your closet, then try it on.
      </PageIntro>

      <Section title="1. The piece you're considering" kicker="Wardrobe Compatibility Score">
        {!cand && !busy && <ImagePicker label="Upload a product photo or screenshot" samples={SAMPLE_PRODUCTS} onPick={(p) => void onPick(p)} />}
        {busy && <Spinner label="Reading the product" />}
        {error && <ErrorNote>{error}</ErrorNote>}
        {cand && (
          <div className="grid grid-2">
            <div className="stack">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cand.image} alt="Product you're considering" className="preview" />
              <button className="btn btn-ghost" type="button" onClick={() => setCand(null)}>
                Check a different piece
              </button>
            </div>
            <div className="stack">
              <p className="row">
                <SourceTag source={cand.source} fallback={cand.fallback} />
              </p>
              <TagEditor tags={cand.tags} onChange={(tags) => setCand({ ...cand, tags })} />
              <div className="form-grid">
                <label htmlFor="price">Price ({profile.currency})</label>
                <input id="price" inputMode="decimal" value={cand.price} onChange={(e) => setCand({ ...cand, price: e.target.value.replace(/[^0-9.]/g, "") })} />
                <label htmlFor="pm">Wears / month</label>
                <input id="pm" type="number" min={0} max={31} value={cand.perMonth} onChange={(e) => setCand({ ...cand, perMonth: Math.max(0, Number(e.target.value)) })} />
                <label htmlFor="months">Keep for (months)</label>
                <input id="months" type="number" min={1} max={120} value={cand.months} onChange={(e) => setCand({ ...cand, months: Math.max(1, Number(e.target.value)) })} />
              </div>
            </div>
          </div>
        )}
      </Section>

      {cand && report && candidate && (
        <>
          <Section title="2. What it unlocks" kicker="With your closet">
            <div className="grid grid-2">
              <div className="stack">
                <p className="unlock" aria-label={`Unlocks ${report.outfitsUnlocked} new outfits with your closet`}>
                  <strong>{report.outfitsUnlocked}</strong>
                  <span>new outfit{report.outfitsUnlocked === 1 ? "" : "s"} with what you own</span>
                </p>
                <p className="small muted">Compatibility {report.score}/100</p>
                <p>
                  <strong style={{ textTransform: "capitalize" }}>{report.verdict}.</strong>
                </p>
                <ul className="small">
                  {report.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <ScoreBar label="Colour compatibility with your closet" value={(colour?.score ?? 0) * 100} />
                {fit ? (
                  <p className="small">{fit.score >= 0.7 ? <strong className="ok">In your palette: </strong> : "Palette: "}{fit.reason}.</p>
                ) : (
                  <p className="muted small">
                    <Link href="/colour">Set your palette</Link> to see if this colour suits you.
                  </p>
                )}
                <p className="small">
                  Expected cost per wear: <strong>{money(cpw, profile.currency)}</strong>{" "}
                  <span className="muted">
                    ({cand.perMonth} wears/month × {cand.months} months)
                  </span>
                </p>
              </div>
              <div className="stack">
                <h3>Pairs with ({report.pairsWith.length})</h3>
                {report.pairsWith.length ? (
                  <div className="strip">
                    {report.pairsWith.slice(0, 8).map((p) => (
                      <figure key={p.garment.id} className="thumb" style={{ width: 72 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.garment.image} alt={p.garment.name} />
                        <figcaption>
                          <span className="thumb-name">{p.garment.name}</span>
                          <span className="thumb-note">{p.outfits} outfits</span>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                ) : (
                  <p className="muted">No complete outfits with what you own yet.</p>
                )}
                {report.duplicates.length > 0 && (
                  <Notice tone="warn">
                    <span>
                      <strong>You may already own this:</strong> {report.duplicates.map((d) => `${d.garment.name} (${Math.round(d.similarity * 100)}% similar)`).join(", ")}.
                    </span>
                  </Notice>
                )}
                {report.duplicates.length > 0 && (
                  <div className="strip">
                    {report.duplicates.slice(0, 3).map((d) => (
                      <GarmentCard key={d.garment.id} g={d.garment} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Section>

          <Section title="3. Try it on with your own pieces" kicker="Before you buy">
            {report.exampleOutfits.length === 0 ? (
              <Notice>It doesn&apos;t complete an outfit with your closet, so you can try it on by itself.</Notice>
            ) : (
              <div className="stack">
                <p className="small muted">Pick one of the {report.outfitsUnlocked} new outfits:</p>
                <div className="chips" role="group" aria-label="New outfits">
                  {report.exampleOutfits.map((o, i) => (
                    <button key={o.map((g) => g.id).join()} type="button" className="chip" aria-pressed={pick === i} onClick={() => setPick(i)}>
                      Outfit {i + 1}
                    </button>
                  ))}
                </div>
                {example && <OutfitStrip garments={example} size={80} />}
              </div>
            )}
            <TryOnPanel garments={example ?? [candidate]} label={`Before buying: ${candidate.name}`} source="buy" />
          </Section>

          <Section title="4. Decide" kicker="Buy, thrift or skip">
            <div className="row">
              <button
                className="btn btn-primary"
                type="button"
                disabled={added}
                onClick={() => {
                  void addGarment({ ...candidate, id: crypto.randomUUID() });
                  setAdded(true);
                }}
              >
                {added ? "Added to your closet" : "I bought it: add to closet"}
              </button>
              <Link
                className="btn"
                href={`/thrift?q=${encodeURIComponent(candidate.name)}&category=${candidate.category}&color=${encodeURIComponent(candidate.colorHex)}&pattern=${candidate.pattern}`}
              >
                Find it second-hand instead
              </Link>
              <button
                className="btn btn-ghost"
                type="button"
                onClick={() => {
                  bumpImpact({ skippedCount: 1, skippedSpend: price > 0 ? price : 0 });
                  setCand(null);
                }}
              >
                Skip it{price > 0 ? ` and keep ${profile.currency}${price}` : ""}
              </button>
            </div>
          </Section>
        </>
      )}
    </div>
  );
}
