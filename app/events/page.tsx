"use client";

import { useMemo, useState } from "react";
import { ShopLinks } from "@/components/ShopLinks";
import { useStore } from "@/components/Store";
import { TryOnPanel } from "@/components/TryOnPanel";
import { EmptyState, Info, Notice, OutfitStrip, PageIntro, ScoreBar, Section, Spinner, Swatch } from "@/components/ui";
import {
  DRESS_CODES,
  EVENTS,
  EVENT_CATEGORIES,
  VENUES,
  daysUntil,
  eventById,
  matchEvent,
  planEvent,
  type DressCodeId,
  type EventCategory,
  type MissingPiece,
  type SavedEvent,
  type TimeOfDay,
} from "@/lib/events";
import { BUDGET_SITES, buildQueries } from "@/lib/shopping";

function NewLinks({ piece }: { piece: MissingPiece }) {
  const [q] = buildQueries(piece.query);
  return (
    <ul className="links">
      {BUDGET_SITES.map((s) => (
        <li key={s.site}>
          <a href={s.build(q)} target="_blank" rel="noopener noreferrer">
            {s.site}
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function MissingCard({ piece }: { piece: MissingPiece }) {
  return (
    <section className="card" aria-label={`Missing: ${piece.label}`} style={{ marginBottom: 0 }}>
      <p className="kicker">{piece.required ? "Missing" : "Nice to have"}</p>
      <h3 style={{ margin: "2px 0 4px" }}>
        {piece.label}: <span className="muted">{piece.query.description}</span>
      </h3>
      <p className="small muted">
        {piece.why}
        {piece.alternative ? ` (${piece.alternative})` : ""}.
      </p>
      <p className="label-mono">Shop new</p>
      <NewLinks piece={piece} />
      <p className="label-mono">Find it second-hand</p>
      <ShopLinks query={{ ...piece.query, kind: "thrift" }} compact />
    </section>
  );
}

export default function EventsPage() {
  const { ready, closet, palette, profile, events, saveEvent, removeEvent, loadSamples } = useStore();
  const [text, setText] = useState("");
  const [category, setCategory] = useState<EventCategory>("Holidays & seasonal");
  const [eventId, setEventId] = useState("christmas-dinner");
  const [venueId, setVenueId] = useState("home");
  const [time, setTime] = useState<TimeOfDay>("evening");
  const [dressCode, setDressCode] = useState<DressCodeId | "">("");
  const [temp, setTemp] = useState(6);
  const [date, setDate] = useState("");
  const [title, setTitle] = useState("");
  const [active, setActive] = useState(0);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [guess, setGuess] = useState<string | null>(null);

  const usePalette = Boolean(palette && profile.usePaletteInPlanner);
  const plan = useMemo(
    () => planEvent(closet, { eventId, venueId, time, dressCode: dressCode || null, tempC: temp, palette: usePalette ? palette : undefined }),
    [closet, eventId, venueId, time, dressCode, temp, palette, usePalette],
  );

  if (!ready) return <Spinner label="Opening your closet" />;

  const pickEvent = (id: string) => {
    const e = eventById(id);
    if (!e) return;
    setEventId(id);
    setCategory(e.category);
    setTime(e.time);
    setActive(0);
    setSavedId(null);
  };

  const onDescribe = () => {
    const e = matchEvent(text);
    if (e) {
      pickEvent(e.id);
      setGuess(`Sounds like: ${e.name}.`);
      if (!title) setTitle(text.trim());
    } else {
      setGuess("We couldn't place that one. Pick the closest event below.");
    }
  };

  const onSave = async () => {
    const id = savedId ?? `ev-${Date.now()}`;
    const entry: SavedEvent = {
      id,
      title: title.trim() || plan.event.name,
      eventId,
      venueId,
      time,
      dressCode: dressCode || null,
      date: date || undefined,
      tempC: temp,
      createdAt: new Date().toISOString(),
    };
    await saveEvent(entry);
    setSavedId(id);
  };

  const load = (s: SavedEvent) => {
    pickEvent(s.eventId);
    setVenueId(s.venueId);
    setTime(s.time);
    setDressCode(s.dressCode ?? "");
    setTemp(s.tempC);
    setDate(s.date ?? "");
    setTitle(s.title);
    setSavedId(s.id);
  };

  const upcoming = [...events].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
  const chosen = plan.picks[active] ?? plan.picks[0];
  const required = plan.missing.filter((m) => m.required);
  const extras = plan.missing.filter((m) => !m.required);

  return (
    <div>
      <PageIntro title="Event stylist">Tell us where you're going. We'll work out the dress code and dress you from your closet.</PageIntro>

      {upcoming.length > 0 && (
        <Section title="My events" kicker="Coming up">
          <ul className="event-list">
            {upcoming.map((s) => {
              const d = daysUntil(s.date);
              return (
                <li key={s.id} className={savedId === s.id ? "event-on" : ""}>
                  <button type="button" className="event-open" onClick={() => load(s)}>
                    <strong>{s.title}</strong>
                    <span className="muted small">
                      {eventById(s.eventId)?.name}
                      {s.date ? ` · ${new Date(`${s.date}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" })}` : ""}
                      {d !== null ? (d === 0 ? " · today" : d === 1 ? " · tomorrow" : d > 0 ? ` · in ${d} days` : " · past") : ""}
                    </span>
                  </button>
                  <button type="button" className="btn btn-small btn-ghost" aria-label={`Remove ${s.title}`} onClick={() => void removeEvent(s.id)}>
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section title="What's the occasion?" kicker="Step 1">
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            onDescribe();
          }}
        >
          <label htmlFor="ev-text" className="visually-hidden">
            Describe the event
          </label>
          <input
            id="ev-text"
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. my niece's christening, NYE on a rooftop, Christmas dinner at Gran's"
            style={{ flex: "1 1 320px" }}
          />
          <button type="submit" className="btn btn-primary" disabled={!text.trim()}>
            Find it
          </button>
        </form>
        {guess && (
          <p className="small" role="status">
            {guess}
          </p>
        )}

        <p className="label-mono">Or browse</p>
        <div className="chips" role="group" aria-label="Event category">
          {EVENT_CATEGORIES.map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="Event" style={{ marginTop: 10 }}>
          {EVENTS.filter((e) => e.category === category).map((e) => (
            <button key={e.id} type="button" className="chip" aria-pressed={eventId === e.id} onClick={() => pickEvent(e.id)}>
              {e.name}
            </button>
          ))}
        </div>
      </Section>

      <Section title="The details" kicker="Step 2">
        <div className="event-form">
          <label htmlFor="ev-venue">
            <span>Venue</span>
            <select id="ev-venue" value={venueId} onChange={(e) => setVenueId(e.target.value)}>
              {VENUES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="ev-code">
            <span>Dress code on the invite</span>
            <select id="ev-code" value={dressCode} onChange={(e) => setDressCode(e.target.value as DressCodeId | "")}>
              <option value="">None / not sure: work it out for me</option>
              {DRESS_CODES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <div>
            <span className="field-label">Time</span>
            <div className="segmented" role="group" aria-label="Time of day">
              {(["daytime", "evening"] as const).map((t) => (
                <button key={t} type="button" className="chip" aria-pressed={time === t} onClick={() => setTime(t)}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <label htmlFor="ev-temp">
            <span>Temperature: {temp}°C</span>
            <input id="ev-temp" type="range" min={-10} max={38} value={temp} onChange={(e) => setTemp(Number(e.target.value))} />
          </label>
          <label htmlFor="ev-date">
            <span>Date (optional)</span>
            <input id="ev-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label htmlFor="ev-title">
            <span>Name it (optional)</span>
            <input id="ev-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={plan.event.name} />
          </label>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button type="button" className="btn" onClick={() => void onSave()}>
            {savedId ? "Update my event" : "Save to my events"}
          </button>
          {savedId && <span className="small ok">Saved on this device.</span>}
        </div>
      </Section>

      <Section title={plan.decision.code.name} kicker={plan.decision.inferred ? "Dress code · inferred" : "Dress code · from the invite"}>
        <p>{plan.decision.code.summary}</p>
        <ScoreBar label="Formality" value={plan.decision.level} max={5} />
        <ul className="small">
          {plan.decision.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        {(plan.colours.prefer.length > 0 || plan.colours.avoidNote) && (
          <div className="stack">
            {plan.colours.prefer.length > 0 && (
              <div className="row">
                <span className="small muted">Colours that suit it:</span>
                <span className="swatches">
                  {plan.colours.prefer.map((c) => (
                    <Swatch key={c.hex} hex={c.hex} name={c.name} size={16} />
                  ))}
                </span>
              </div>
            )}
            {plan.colours.avoidNote && <p className="small"><strong>Colour rule:</strong> {plan.colours.avoidNote}</p>}
          </div>
        )}
        <p className="label-mono">Tips for a {plan.event.name.toLowerCase()}</p>
        <ul className="small">
          {plan.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </Section>

      {closet.length === 0 ? (
        <EmptyState title="Your closet is empty" action={<button className="btn btn-primary" type="button" onClick={() => void loadSamples()}>Load the sample closet</button>}>
          Add some pieces so we can dress you for this.
        </EmptyState>
      ) : (
        <>
          <Notice tone={plan.status === "ready" ? "ok" : "warn"}>{plan.headline}</Notice>

          {plan.picks.length > 0 && (
            <div className="grid grid-3" style={{ marginBottom: 20 }}>
              {plan.picks.map((p, i) => (
                <section key={p.garments.map((g) => g.id).join()} className="card" aria-labelledby={`evpick-${i}`} style={{ marginBottom: 0 }}>
                  <p className="kicker">Look {i + 1}</p>
                  <h2 id={`evpick-${i}`}>{Math.round(p.total * 100)}% match</h2>
                  <OutfitStrip garments={p.garments} size={64} />
                  <ul className="factors">
                    {p.factors.map((f) => (
                      <li key={f.key}>
                        <ScoreBar label={f.label} value={f.score * 100} />
                        <span className="factor-reason">{f.reason}</span>
                      </li>
                    ))}
                  </ul>
                  <button type="button" className={`btn ${active === i ? "btn-primary" : ""}`} aria-pressed={active === i} onClick={() => setActive(i)}>
                    {active === i ? "Selected" : "Wear this"}
                  </button>
                </section>
              ))}
            </div>
          )}

          {required.length > 0 && (
            <Section title="What you'd need" kicker="Shopping list">
              <div className="grid grid-2">
                {required.map((m) => (
                  <MissingCard key={m.slot} piece={m} />
                ))}
              </div>
              <p className="muted small" style={{ marginTop: 12 }}>
                Try second-hand first: it's cheaper for a one-off event, and kinder to the planet. Renting is worth a look for black tie too.
              </p>
            </Section>
          )}

          {extras.length > 0 && (
            <Section title={plan.picks.length ? "Make it even better" : "Also worth having"} kicker="Optional">
              <div className="grid grid-2">
                {extras.map((m) => (
                  <MissingCard key={m.slot} piece={m} />
                ))}
              </div>
            </Section>
          )}

          {plan.excluded.length > 0 && (
            <Info label={`Why ${plan.excluded.length} piece${plan.excluded.length > 1 ? "s were" : " was"} left out`}>
              <ul>
                {plan.excluded.map((x) => (
                  <li key={x.garment.id}>
                    {x.garment.name}: {x.reason}
                  </li>
                ))}
              </ul>
            </Info>
          )}

          {chosen && (
            <Section title="See it on you" kicker="Try-on">
              <TryOnPanel garments={chosen.garments} label={title.trim() || plan.event.name} source="stylist" />
            </Section>
          )}
        </>
      )}
    </div>
  );
}
