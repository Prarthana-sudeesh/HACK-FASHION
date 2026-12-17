"use client";

import { useEffect, useMemo, useState } from "react";
import { RecreatePanel } from "@/components/RecreatePanel";
import { useStore } from "@/components/Store";
import { PageIntro, Section, SourceTag, Spinner, Swatch } from "@/components/ui";
import { api } from "@/lib/api";
import { matchPieces } from "@/lib/matching";
import { type TrendExplanation, mockTrendExplanation } from "@/lib/mocks";
import { JsonTrendProvider, newAlerts, rankTrends, trendPieces, trendsUpdatedAt } from "@/lib/trends";
import { TREND_STAGES, type Trend, type TrendStage } from "@/lib/types";

const provider = new JsonTrendProvider();

export default function TrendsPage() {
  const { ready, closet, profile, palette, seenTrends, markTrendsSeen } = useStore();
  const [trends, setTrends] = useState<Trend[] | null>(null);
  const [stage, setStage] = useState<TrendStage | "all">("all");
  const [selected, setSelected] = useState<Trend | null>(null);
  const [expl, setExpl] = useState<{ data: TrendExplanation; source: "ai" | "mock"; fallback?: string } | null>(null);
  const [explBusy, setExplBusy] = useState(false);

  useEffect(() => {
    void provider.list().then(setTrends);
  }, []);

  const ranked = useMemo(() => (trends ? rankTrends(trends, closet, { aesthetics: profile.aesthetics, palette }) : []), [trends, closet, profile.aesthetics, palette]);
  const alerts = newAlerts(ranked, seenTrends);
  const shown = ranked.filter((r) => stage === "all" || r.trend.stage === stage);

  async function adapt(t: Trend) {
    setSelected(t);
    setExpl(null);
    setExplBusy(true);
    const owned = matchPieces(trendPieces(t), closet)
      .filter((m) => m.matched && m.best)
      .map((m) => m.best?.garment.name ?? "");
    try {
      const r = await api.trend(t.id, owned);
      setExpl({ data: r.result, source: r.source, fallback: r.fallback });
    } catch {
      setExpl({ data: mockTrendExplanation(t, owned), source: "mock", fallback: "Explanation service unavailable." });
    } finally {
      setExplBusy(false);
    }
    requestAnimationFrame(() => document.getElementById("adapt")?.scrollIntoView({ behavior: "smooth" }));
  }

  if (!ready || !trends) return <Spinner label="Loading trends" />;

  return (
    <div>
      <PageIntro title="Trend radar">
        What&apos;s emerging, rising, mainstream and fading, ranked by how well each trend fits your closet and style, and how to wear it with what you
        already own.
      </PageIntro>
      <p className="muted small">
        Source: {provider.label}. Last updated {new Date(trendsUpdatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}. Stage and
        longevity are editorial estimates, not measured statistics. Each trend lists publications to read more.
      </p>

      {alerts.length > 0 && (
        <div className="alert-banner" role="status">
          <p>
            <strong>
              {alerts.length} new trend{alerts.length === 1 ? "" : "s"} for you:
            </strong>{" "}
            {alerts
              .slice(0, 4)
              .map((a) => a.trend.name)
              .join(", ")}
            {alerts.length > 4 ? "…" : ""}
          </p>
          <button type="button" className="btn btn-small" style={{ borderColor: "#fff" }} onClick={() => void markTrendsSeen(alerts.map((a) => a.trend.id))}>
            Mark as seen
          </button>
        </div>
      )}

      <div className="chips" role="group" aria-label="Filter by stage" style={{ marginBottom: 16 }}>
        {(["all", ...TREND_STAGES] as const).map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={stage === s} onClick={() => setStage(s)}>
            {s}
          </button>
        ))}
      </div>

      {selected && (
        <section className="card" id="adapt" aria-labelledby="adapt-title">
          <header className="card-head">
            <div>
              <p className="kicker">Trend adaptation</p>
              <h2 id="adapt-title">Wear {selected.name} with your closet</h2>
            </div>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setSelected(null)}>
              Close
            </button>
          </header>
          {explBusy && <Spinner label="Working out how to wear it" />}
          {expl && (
            <div className="stack">
              <p className="row">
                <SourceTag source={expl.source} fallback={expl.fallback} /> {expl.data.summary}
              </p>
              <ul className="small">
                {expl.data.howToWear.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              <p className="muted small">{expl.data.caution}</p>
            </div>
          )}
          <hr />
          <RecreatePanel pieces={trendPieces(selected)} label={`Trend: ${selected.name}`} source="trend" />
        </section>
      )}

      <div className="grid grid-3">
        {shown.map(({ trend: t, fit, reasons }) => (
          <Section key={t.id} title={t.name} kicker={`${fit}% fit for you`}>
            <div className="trend-card">
              <p className="row">
                <span className="tag tag-stage">{t.stage}</span>
                <span className="tag tag-plain">{t.longevity}</span>
                <span className="muted small">editorial estimate</span>
                {alerts.some((a) => a.trend.id === t.id) && <span className="tag tag-ai">new for you</span>}
              </p>
              <p className="small">{t.description}</p>
              <div className="swatches">
                {t.colors.map((c) => (
                  <Swatch key={c.hex} hex={c.hex} name={c.name} size={14} />
                ))}
              </div>
              {reasons.length > 0 && <p className="small muted">Why for you: {reasons.join("; ")}.</p>}
              <details className="small">
                <summary>Key pieces and sources</summary>
                <ul>
                  {t.keyGarments.map((k) => (
                    <li key={k.description}>{k.description}</li>
                  ))}
                </ul>
                <p>Read more:</p>
                <ul>
                  {t.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer">
                        {s.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
              <button type="button" className="btn btn-primary btn-small" onClick={() => void adapt(t)}>
                Wear it with my closet
              </button>
            </div>
          </Section>
        ))}
      </div>
    </div>
  );
}
