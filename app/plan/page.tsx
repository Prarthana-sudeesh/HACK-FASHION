"use client";

import { useEffect, useMemo, useState } from "react";
import { ForgottenNudges } from "@/components/ForgottenNudges";
import { useStore } from "@/components/Store";
import { TryOnPanel } from "@/components/TryOnPanel";
import { EmptyState, OutfitStrip, PageIntro, Spinner } from "@/components/ui";
import { bumpImpact } from "@/lib/impact";
import { OCCASIONS, type Garment, type Occasion } from "@/lib/types";
import { defaultWeek, planWeek, type DayPlanInput } from "@/lib/wardrobe";

type Weather = { state: "idle" | "loading" | "live" | "error"; note?: string };

/** Open-Meteo: free, no key. Returns the next 7 daily highs for a location. */
async function forecast(lat: number, lon: number): Promise<number[]> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&daily=temperature_2m_max&forecast_days=7&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Forecast unavailable");
  const data = (await res.json()) as { daily?: { temperature_2m_max?: number[] } };
  const temps = data.daily?.temperature_2m_max;
  if (!temps || temps.length < 7) throw new Error("Forecast unavailable");
  return temps;
}

export default function PlanPage() {
  const { ready, closet, palette, profile, loadSamples, logWear } = useStore();
  const [days, setDays] = useState<DayPlanInput[]>(() => defaultWeek(new Date()));
  const [weather, setWeather] = useState<Weather>({ state: "idle" });
  const [openDay, setOpenDay] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [wornDays, setWornDays] = useState<number[]>([]);

  // Plan from a snapshot so logging a wear doesn't reshuffle the week.
  const [base, setBase] = useState<Garment[]>([]);
  useEffect(() => {
    if (ready && base.length !== closet.length) setBase(closet);
  }, [ready, closet, base.length]);
  const usePalette = Boolean(palette && profile.usePaletteInPlanner);
  const week = useMemo(() => planWeek(base, days, { palette: usePalette ? palette : undefined }), [base, days, palette, usePalette]);

  function setDay(i: number, patch: Partial<DayPlanInput>) {
    setDays((d) => d.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    setSaved(false);
  }

  function useForecast() {
    if (!navigator.geolocation) return setWeather({ state: "error", note: "Location isn't available in this browser." });
    setWeather({ state: "loading" });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const temps = await forecast(pos.coords.latitude, pos.coords.longitude);
          setDays((d) => d.map((x, i) => ({ ...x, tempC: Math.round(temps[i]) })));
          setWeather({ state: "live", note: "Live 7-day forecast" });
          setSaved(false);
        } catch {
          setWeather({ state: "error", note: "Couldn't load the forecast. Set temperatures by hand." });
        }
      },
      () => setWeather({ state: "error", note: "Location was blocked. Set temperatures by hand." }),
      { timeout: 10000 },
    );
  }

  if (!ready) return <Spinner label="Opening your closet" />;
  if (closet.length === 0)
    return (
      <EmptyState title="Your closet is empty" action={<button className="btn btn-primary" type="button" onClick={() => void loadSamples()}>Load the sample closet</button>}>
        Add some pieces and the stylist plans your week.
      </EmptyState>
    );

  const active = openDay !== null ? week[openDay] : null;

  return (
    <div>
      <PageIntro title="Plan my week">Seven outfits from your closet. Weather-aware, no repeats.</PageIntro>

      <div className="plan-tools row">
        <button type="button" className="btn" onClick={useForecast} disabled={weather.state === "loading"}>
          {weather.state === "loading" ? "Getting forecast…" : "Use my local forecast"}
        </button>
        {weather.note && <span className={`small ${weather.state === "error" ? "muted" : ""}`}>{weather.note}</span>}
        <button
          type="button"
          className="btn btn-primary"
          disabled={saved}
          onClick={() => {
            bumpImpact({ outfitsPlanned: week.filter((d) => d.garments.length).length });
            setSaved(true);
          }}
        >
          {saved ? "Week saved" : "Save this week"}
        </button>
      </div>

      <ol className="week">
        {week.map((d, i) => (
          <li key={i} className={`week-day ${openDay === i ? "on" : ""}`}>
            <div className="week-head">
              <strong>{d.label}</strong>
              <select aria-label={`${d.label} occasion`} value={d.occasion} onChange={(e) => setDay(i, { occasion: e.target.value as Occasion })}>
                {OCCASIONS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
              <label className="week-temp">
                <span className="visually-hidden">{d.label} temperature</span>
                <input type="number" min={-15} max={40} value={d.tempC} onChange={(e) => setDay(i, { tempC: Number(e.target.value) })} />
                °C
              </label>
            </div>
            {d.garments.length ? (
              <>
                <OutfitStrip garments={d.garments} size={54} />
                {d.notes.length > 0 && (
                  <ul className="week-notes">
                    {d.notes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                )}
                <div className="row">
                  <button type="button" className="btn btn-small" aria-expanded={openDay === i} onClick={() => setOpenDay(openDay === i ? null : i)}>
                    {openDay === i ? "Close" : "Try it on"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-small btn-ghost"
                    disabled={wornDays.includes(i)}
                    onClick={() => {
                      void logWear(d.garments.map((g) => g.id));
                      setWornDays((w) => [...w, i]);
                    }}
                  >
                    {wornDays.includes(i) ? "Worn ✓" : "Wore it"}
                  </button>
                </div>
              </>
            ) : (
              <p className="small muted">{d.notes[0]}</p>
            )}
          </li>
        ))}
      </ol>

      {active && openDay !== null && (
        <section className="card">
          <p className="kicker">{active.label}</p>
          <TryOnPanel garments={active.garments} label={`${active.label}: ${active.occasion}`} source="stylist" />
        </section>
      )}

      <ForgottenNudges />
    </div>
  );
}
