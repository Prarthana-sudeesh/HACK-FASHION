"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { GarmentCard } from "@/components/GarmentCard";
import { useStore } from "@/components/Store";
import { EmptyState, ErrorNote, Notice, OutfitStrip, PageIntro, Section, SourceTag, Spinner } from "@/components/ui";
import { ApiError, api, type AiResult } from "@/lib/api";
import { compatibilityReport } from "@/lib/compatibility";
import { type Addition, type CompletionResult, type SourceMode, fitProfileOf, sizeFor, sizeNote, sourceLinks } from "@/lib/sourcing";
import { planOutfits } from "@/lib/stylist";
import { DEPARTMENTS, FITS, type FitProfile, type Garment } from "@/lib/types";

export default function CompletePage() {
  return (
    <Suspense fallback={<Spinner label="Loading" />}>
      <Complete />
    </Suspense>
  );
}

const SIZE_HINTS: Record<keyof FitProfile["sizes"], { label: string; placeholder: string; options: string[] }> = {
  top: { label: "Tops & outerwear", placeholder: "e.g. M", options: ["XXS", "XS", "S", "M", "L", "XL", "XXL"] },
  bottom: { label: "Bottoms", placeholder: "e.g. W30 or UK 10", options: ["W26", "W28", "W30", "W32", "W34", "UK 6", "UK 8", "UK 10", "UK 12", "UK 14", "S", "M", "L"] },
  dress: { label: "Dresses", placeholder: "e.g. UK 10", options: ["UK 6", "UK 8", "UK 10", "UK 12", "UK 14", "UK 16", "XS", "S", "M", "L"] },
  shoes: { label: "Shoes", placeholder: "e.g. UK 7", options: ["UK 3", "UK 4", "UK 5", "UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11", "UK 12"] },
};

/** One per category; a dress replaces a top and bottom, and the other way round. */
function toggle(ids: string[], g: Garment, closet: Garment[]): string[] {
  if (ids.includes(g.id)) return ids.filter((id) => id !== g.id);
  const clash = (other: Garment) =>
    other.category === g.category || (g.category === "dress" && (other.category === "top" || other.category === "bottom")) || (other.category === "dress" && (g.category === "top" || g.category === "bottom"));
  const kept = ids.filter((id) => {
    const other = closet.find((x) => x.id === id);
    return other ? !clash(other) : false;
  });
  return [...kept, g.id];
}

function Complete() {
  const params = useSearchParams();
  const { ready, closet, profile, palette, setProfile, loadSamples } = useStore();
  const fit = fitProfileOf(profile);
  const [ids, setIds] = useState<string[] | null>(null);
  const [mode, setMode] = useState<SourceMode>("thrift");
  const [res, setRes] = useState<AiResult<CompletionResult> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Starting outfit: ?ids= from the stylist, otherwise today's top casual pick.
  useEffect(() => {
    if (!ready || ids !== null) return;
    const fromUrl = (params.get("ids") ?? "").split(",").filter((id) => closet.some((g) => g.id === id));
    if (fromUrl.length) return setIds(fromUrl);
    const pick = planOutfits(closet, { occasion: "casual", tempC: 14 }, 1)[0];
    setIds(pick ? Object.values(pick.outfit).filter((x): x is string => Boolean(x)) : []);
  }, [ready, ids, params, closet]);

  const selected = useMemo(() => (ids ?? []).map((id) => closet.find((g) => g.id === id)).filter((g): g is Garment => Boolean(g)), [ids, closet]);

  const saveFit = (patch: Partial<FitProfile>) => void setProfile({ fitProfile: { ...fit, ...patch, sizes: { ...fit.sizes, ...patch.sizes } } });

  async function suggest() {
    if (!selected.length) return;
    setLoading(true);
    setError(null);
    try {
      const r = await api.complete(
        selected.map((g) => ({ category: g.category, name: g.name, colorHex: g.colorHex, pattern: g.pattern, styles: g.styles })),
        profile.aesthetics,
        palette?.colors.map((c) => c.hex) ?? [],
        fit,
      );
      setRes(r);
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't get suggestions. Try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!ready || ids === null) return <Spinner label="Opening your closet" />;

  if (closet.length === 0)
    return (
      <EmptyState title="Your closet is empty" action={<button className="btn btn-primary" type="button" onClick={() => void loadSamples()}>Load the sample closet</button>}>
        Add a few pieces so the stylist has an outfit to complete.
      </EmptyState>
    );

  return (
    <div>
      <PageIntro title="Complete the look">
        Choose an outfit you own. The stylist suggests the pieces that would finish it, then finds each one in your size and fit: second-hand on Depop and Vinted, or new from ASOS and Aelfric Eden.
      </PageIntro>

      <Section title="The outfit" kicker="01 · From your closet" actions={<span className="muted small">{selected.length} selected · one per category</span>}>
        {selected.length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <OutfitStrip garments={selected} size={84} />
          </div>
        )}
        <div className="grid grid-cards">
          {closet.map((g) => (
            <GarmentCard key={g.id} g={g} pressed={(ids ?? []).includes(g.id)} onClick={() => setIds(toggle(ids ?? [], g, closet))} />
          ))}
        </div>
      </Section>

      <section id="fit">
        <Section title="Your size and fit" kicker="02 · Saved on this device">
          <div className="stack">
            <div>
              <p className="form-label" style={{ padding: 0, marginBottom: 10 }}>
                Fit preference
              </p>
              <div className="chips" role="group" aria-label="Fit preference">
                {FITS.map((f) => (
                  <button key={f} type="button" className="chip" aria-pressed={fit.fit === f} onClick={() => saveFit({ fit: f })}>
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="form-label" style={{ padding: 0, marginBottom: 10 }}>
                Shop
              </p>
              <div className="chips" role="group" aria-label="Department">
                {DEPARTMENTS.map((d) => (
                  <button key={d} type="button" className="chip" aria-pressed={fit.department === d} onClick={() => saveFit({ department: d })}>
                    {d === "any" ? "All / unisex" : d}
                  </button>
                ))}
              </div>
            </div>
            <div className="fit-grid">
              {(Object.keys(SIZE_HINTS) as (keyof FitProfile["sizes"])[]).map((k) => (
                <label key={k} className="field" htmlFor={`size-${k}`}>
                  <span>{SIZE_HINTS[k].label}</span>
                  <input
                    id={`size-${k}`}
                    list={`sizes-${k}`}
                    maxLength={12}
                    placeholder={SIZE_HINTS[k].placeholder}
                    value={fit.sizes[k] ?? ""}
                    onChange={(e) => saveFit({ sizes: { [k]: e.target.value } })}
                  />
                  <datalist id={`sizes-${k}`}>
                    {SIZE_HINTS[k].options.map((o) => (
                      <option key={o} value={o} />
                    ))}
                  </datalist>
                </label>
              ))}
            </div>
          </div>
          <div className="row" style={{ marginTop: 28 }}>
            <button type="button" className="btn btn-primary" disabled={!selected.length || loading} onClick={() => void suggest()}>
              {loading ? "Styling…" : res ? "Suggest again" : "Suggest additions"} <span className="arrow">→</span>
            </button>
            {!selected.length && <span className="muted small">Select at least one piece.</span>}
            {loading && <Spinner label="The stylist is looking" />}
          </div>
          {error && <ErrorNote onRetry={() => void suggest()}>{error}</ErrorNote>}
        </Section>
      </section>

      {res && (
        <div ref={resultsRef} style={{ scrollMarginTop: 120 }}>
          <Section title="What would finish it" kicker="03 · The stylist's additions" actions={<SourceTag source={res.source} fallback={res.fallback} />}>
            <p className="lead" style={{ maxWidth: 760 }}>
              {res.result.direction}
            </p>
            {res.fallback && <Notice>{res.fallback}</Notice>}
            <div className="row" style={{ justifyContent: "space-between", marginTop: 20 }}>
              <div className="mode-switch" data-mode={mode} role="group" aria-label="How to buy">
                <button type="button" aria-pressed={mode === "thrift"} onClick={() => setMode("thrift")}>
                  Thrift it
                </button>
                <button type="button" aria-pressed={mode === "new"} onClick={() => setMode("new")}>
                  Buy new
                </button>
              </div>
              <span className="muted small">{mode === "thrift" ? "Depop · Vinted, second-hand" : "ASOS · Aelfric Eden, new"}</span>
            </div>
            <div className="additions">
              {res.result.additions.map((a, i) => (
                <AdditionCard key={`${a.description}-${i}`} a={a} fit={fit} mode={mode} closet={closet} />
              ))}
            </div>
            <Notice>
              Search links only: we don&apos;t scrape these sites or show prices, so compare on site. Aelfric Eden takes an exact size filter for letter sizes (S, M, L…).
              Depop and Vinted don&apos;t publish their size-filter format, so your size goes into the search text; tick it in the site&apos;s size filter for exact results.
            </Notice>
          </Section>
        </div>
      )}
    </div>
  );
}

function AdditionCard({ a, fit, mode, closet }: { a: Addition; fit: FitProfile; mode: SourceMode; closet: Garment[] }) {
  const links = sourceLinks(a, fit, mode);
  const size = sizeFor(a.category, fit);
  const unlocked = useMemo(() => {
    const virtual: Garment = {
      id: "candidate-addition",
      name: a.description,
      category: a.category,
      colorHex: a.colorHex,
      colorName: a.colorName,
      pattern: a.pattern,
      styles: a.styles,
      occasions: ["casual", "university", "work"],
      warmth: a.category === "outerwear" ? 4 : 2,
      wears: 0,
      createdAt: new Date().toISOString(),
      image: "",
      tagSource: "manual",
    };
    return compatibilityReport(virtual, closet).outfitsUnlocked;
  }, [a, closet]);

  return (
    <article className="addition">
      <div className="addition-swatch" style={{ background: a.colorHex }}>
        <span className="addition-cat">{a.category}</span>
      </div>
      <div className="addition-body">
        <h3>{a.description}</h3>
        <p className="small muted" style={{ margin: 0 }}>
          {a.silhouette}
          {size ? ` · your size ${size}` : ""}
        </p>
        <p className="addition-why">{a.why}</p>
        {unlocked > 0 && <span className="unlock">Unlocks {unlocked} new outfits with your closet</span>}
        <ul className="source-list">
          {links.map((l) => (
            <li key={l.site}>
              <a className="source-link" href={l.url} target="_blank" rel="noopener noreferrer">
                <strong>{l.site}</strong>
                <span className="arrow" aria-hidden="true">
                  →
                </span>
                <span className="source-meta">
                  &ldquo;{l.query}&rdquo; · {sizeNote(l)}
                </span>
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
        {mode === "thrift" && (
          <Link className="small" href={`/thrift?q=${encodeURIComponent(a.description)}&category=${a.category}&color=${encodeURIComponent(a.colorHex)}&pattern=${a.pattern}`}>
            More second-hand sites and the sustainability estimate
          </Link>
        )}
      </div>
    </article>
  );
}
