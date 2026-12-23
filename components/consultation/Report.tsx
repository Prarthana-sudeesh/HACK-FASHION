"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useStore } from "@/components/Store";
import { AESTHETICS } from "@/lib/types";
import type { Consultation } from "@/lib/consultation/classify";
import { HAIR_EYEWEAR, type Season, type Shade } from "@/lib/consultation/seasons";
import { paletteFit } from "@/lib/colors";
import type { Palette } from "@/lib/types";
import { Alpaca } from "./Alpaca";
import { Capsule } from "./Capsule";
import { ColourCheckTool } from "./ColourCheckTool";
import { OutfitStudio } from "./OutfitStudio";
import { Draping } from "./Draping";
import { GarmentTryOn } from "./GarmentTryOn";

const PAGES = [
  { id: "season", tab: "Season", title: "Your season", note: "" },
  { id: "colouring", tab: "Colouring", title: "Your colouring", note: "What the light revealed." },
  { id: "drapes", tab: "Drapes", title: "The draping", note: "Fabric by fabric, side by side." },
  { id: "palette", tab: "Palette", title: "Your palette", note: "Tap any shade to copy it." },
  { id: "beauty", tab: "Beauty", title: "Jewellery and make-up", note: "The finishing touches." },
  { id: "check", tab: "Colour check", title: "Will this suit me?", note: "Check a piece before you buy it." },
  { id: "outfits", tab: "Outfits", title: "The outfit studio", note: "Play until it feels like you." },
  { id: "capsule", tab: "Capsule", title: "Your capsule", note: "A small wardrobe that works hard." },
  { id: "tryon", tab: "Try on", title: "Try a colour on", note: "See it before you wear it." },
  { id: "keep", tab: "Keep", title: "Take it with you", note: "Your notes, card and next steps." },
] as const;
type PageId = (typeof PAGES)[number]["id"];

/** One page of the report. All pages stay in the document so printing includes them. */
function Page({ id, at, children }: { id: PageId; at: PageId; children: ReactNode }) {
  const i = PAGES.findIndex((p) => p.id === id);
  const meta = PAGES[i];
  return (
    <section className={`pc-page ${id === at ? "on" : ""}`} id={`page-${id}`} aria-label={meta.title}>
      {id !== "season" && (
        <header className="pc-page-head">
          <span className="pc-eyebrow">Chapter {i} of {PAGES.length - 1}</span>
          <h2>{meta.title}</h2>
          <p>{meta.note}</p>
          <span className="pc-rule" aria-hidden="true">✦</span>
        </header>
      )}
      <div className="pc-page-body">{children}</div>
    </section>
  );
}

function Shades({ shades, large }: { shades: Shade[]; large?: boolean }) {
  const [copied, setCopied] = useState("");
  return (
    <ul className={`pc-shades ${large ? "pc-shades-lg" : ""}`}>
      {shades.map((c) => (
        <li key={c.hex + c.name}>
          <button
            type="button"
            title={`Copy ${c.hex}`}
            onClick={() => void navigator.clipboard?.writeText(c.hex).then(() => setCopied(c.hex))}
          >
            <span className="pc-chip" style={{ background: c.hex }} />
            <span className="pc-chip-name">{c.name}</span>
            <code>{copied === c.hex ? "copied" : c.hex}</code>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Axis({ label, value, low, high }: { label: string; value: number; low: string; high: string }) {
  return (
    <div className="pc-axis" role="meter" aria-label={`${label}: ${low} to ${high}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <span>{low}</span>
      <div>
        <i style={{ left: `${value * 100}%` }} />
      </div>
      <span>{high}</span>
    </div>
  );
}

/** A shopping card to keep on a phone. Drawn locally; contains no photo. */
function downloadCard(season: Season) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1600;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#f5f0e8";
  ctx.fillRect(0, 0, 1080, 1600);
  ctx.fillStyle = "#3a2f27";
  ctx.textAlign = "center";
  ctx.font = "64px Georgia, serif";
  ctx.fillText(season.name, 540, 120);
  ctx.font = "26px Georgia, serif";
  ctx.fillText(season.keywords, 540, 170);
  const grid = (title: string, shades: Shade[], top: number) => {
    ctx.fillStyle = "#3a2f27";
    ctx.font = "28px Georgia, serif";
    ctx.fillText(title, 540, top);
    shades.forEach((c, i) => {
      const x = 75 + (i % 6) * 160;
      const y = top + 30 + Math.floor(i / 6) * 230;
      ctx.fillStyle = c.hex;
      ctx.fillRect(x, y, 130, 150);
      ctx.fillStyle = "#3a2f27";
      ctx.font = "18px Georgia, serif";
      ctx.fillText(c.name, x + 65, y + 178, 150);
      ctx.fillText(c.hex, x + 65, y + 202);
    });
  };
  grid("Best colours", season.best, 260);
  grid("Neutrals", season.neutrals, 820);
  grid("Approach with care", season.caution, 1140);
  ctx.font = "22px Georgia, serif";
  ctx.fillText("A styling guide, not a rule. Screens vary: check fabric in daylight.", 540, 1520);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `${season.id}-colour-card.png`;
  a.click();
}

export function Report({ result, photo, onRestart }: { result: Consultation; photo: string | null; onRestart: () => void }) {
  const { closet, profile, setProfile } = useStore();
  const [at, setAt] = useState<PageId>("season");
  const index = PAGES.findIndex((p) => p.id === at);
  // Inconclusive results let the user choose between the two candidates by draping.
  const [chosen, setChosen] = useState(result.season.id);
  const season = chosen === result.runnerUp.id ? result.runnerUp : result.season;
  const other = season.id === result.season.id ? result.runnerUp : result.season;
  const o = result.observation;
  const ai = o.source === "ai";

  const palette: Palette = { id: season.id, name: season.name, description: season.keywords, colors: [...season.best, ...season.neutrals], avoid: season.caution };
  const matches = closet.map((g) => ({ g, fit: paletteFit(g.colorHex, palette) })).sort((x, y) => y.fit.score - x.fit.score);
  const great = matches.filter((m) => m.fit.score >= 0.7);
  const gaps = season.best.filter((c) => !closet.some((g) => paletteFit(g.colorHex, { ...palette, colors: [c] }).distance < 20)).slice(0, 4);
  const applied = profile.paletteId === season.family && profile.usePaletteInPlanner;

  // Turning a page brings its top into view.
  const root = useRef<HTMLElement>(null);
  const turned = useRef(false);
  useEffect(() => {
    if (turned.current) root.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    root.current?.querySelector(".pc-rail [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
    turned.current = true;
  }, [at]);

  return (
    <article className="pc-report" ref={root}>
      <nav className="pc-rail pc-noprint" aria-label="Report pages">
        {PAGES.map((p) => (
          <button key={p.id} type="button" aria-current={p.id === at ? "page" : undefined} onClick={() => setAt(p.id)}>
            {p.tab}
          </button>
        ))}
      </nav>
      <div key={at} className="pc-sweep pc-noprint" aria-hidden="true">
        {season.best.slice(0, 8).map((c, i) => (
          <span key={c.hex} style={{ background: c.hex, animationDelay: `${i * 45}ms` }} />
        ))}
      </div>
      <Page id="season" at={at}>
      <header className="pc-cover">
        <Alpaca scarf={season.best[0].hex} size={110} />
        <span className="pc-eyebrow">{result.conclusive ? "Your colour season" : "Two seasons to compare"}</span>
        <h1>{result.conclusive ? season.name : `${result.season.name} or ${result.runnerUp.name}`}</h1>
        <p className="pc-keywords">{season.keywords}</p>
        <p className="pc-lead">{season.portrait}</p>
        <div className="pc-band" aria-hidden="true">
          {season.best.map((c) => (
            <span key={c.hex} style={{ background: c.hex }} />
          ))}
        </div>
        <p className="pc-fine">
          {ai ? "AI photo observation (Google Gemini)" : "Self-assessment (no AI)"} · confidence {Math.round(result.confidence * 100)}% · closest alternative: {other.name}
        </p>
        {!result.conclusive && (
          <div className="pc-note" role="status">
            <p>The evidence isn&apos;t strong enough to name one season with confidence. Compare both in the draping below, or retake your photo in daylight.</p>
            <div className="pc-actions">
              {[result.season, result.runnerUp].map((s) => (
                <button key={s.id} type="button" className="pc-btn pc-btn-quiet" aria-pressed={chosen === s.id} onClick={() => setChosen(s.id)}>
                  Show {s.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>
      </Page>

      <Page id="colouring" at={at}>
        <dl className="pc-facts">
          <div><dt>Undertone</dt><dd>{result.undertone}</dd></div>
          <div><dt>Skin depth</dt><dd>{o.skinDepth}</dd></div>
          <div><dt>Hair</dt><dd>{o.hair}</dd></div>
          <div><dt>Eyes</dt><dd>{o.eyes}</dd></div>
        </dl>
        <Axis label="Undertone" value={(o.axes.temperature + 1) / 2} low="Cool" high="Warm" />
        <Axis label="Value" value={(o.axes.value + 1) / 2} low="Deep" high="Light" />
        <Axis label="Chroma" value={(o.axes.chroma + 1) / 2} low="Muted" high="Clear" />
        <Axis label="Contrast" value={o.axes.contrast} low="Low" high="High" />
        <div className="pc-why">
          <p><strong>Why this undertone.</strong> {o.reasoning.undertone}</p>
          <p><strong>Value.</strong> {o.reasoning.value}</p>
          <p><strong>Chroma.</strong> {o.reasoning.chroma}</p>
          <p><strong>Contrast.</strong> {o.reasoning.contrast}</p>
          <p className="pc-fine">Undertone and skin depth are judged separately. Your season is the closest match on these four measures across twelve seasonal profiles.</p>
        </div>
        {o.caveats.length > 0 && (
          <ul className="pc-note">
            {o.caveats.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}

      {o.signature && o.signature.length > 0 && (
        <>
          <h3>Your signature colours</h3>
          <p>Sampled from your own photo: the tones that echo your hair, eyes and skin, not a fixed palette.</p>
          <ul className="pc-signature">
            {o.signature.map((c, i) => (
              <li key={`${c.hex}-${i}`} style={{ ["--d" as string]: `${i * 90}ms` }}>
                <button type="button" title={`Copy ${c.hex}`} onClick={() => void navigator.clipboard?.writeText(c.hex)}>
                  <span style={{ background: c.hex }} />
                  <strong>{c.name}</strong>
                  <code>{c.hex}</code>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      </Page>

      <Page id="drapes" at={at}>
        <Draping key={season.id} season={season} photo={photo} />
      </Page>

      <Page id="palette" at={at}>
        <h3>Best colours</h3>
        <Shades shades={season.best} large />
        <h3>Your neutrals</h3>
        <Shades shades={season.neutrals} />
        <h3>Approach with care</h3>
        <Shades shades={season.caution} />
        <p className="pc-fine">Love one of these anyway? Wear it away from your face.</p>
      </Page>

      <Page id="beauty" at={at}>
        <p className="pc-metal">
          <span className={`pc-ring pc-ring-${season.metals.first.replace(" ", "-")}`} aria-hidden="true" />
          <span>
            <strong>{season.metals.first[0].toUpperCase() + season.metals.first.slice(1)} first</strong> ({season.metals.also.join(", ")} also work). {season.metals.why}
          </span>
        </p>
        <h3>Lips</h3>
        <Shades shades={season.makeup.lips} />
        <h3>Blush</h3>
        <Shades shades={season.makeup.blush} />
        <h3>Eyes</h3>
        <Shades shades={season.makeup.eyes} />
        <h3>Foundation</h3>
        <p>{season.makeup.foundation} Swatch on your jaw in daylight before buying.</p>
        <h3>Hair and eyewear</h3>
        <dl className="pc-facts pc-facts-wide">
          <div><dt>Hair colour</dt><dd>{HAIR_EYEWEAR[season.family].hair}</dd></div>
          <div><dt>Frames</dt><dd>{HAIR_EYEWEAR[season.family].eyewear}</dd></div>
          <div><dt>Avoid</dt><dd>{HAIR_EYEWEAR[season.family].avoid}</dd></div>
        </dl>
      </Page>

      <Page id="check" at={at}>
        <ColourCheckTool key={season.id} season={season} />
      </Page>

      <Page id="outfits" at={at}>
        <OutfitStudio key={season.id} season={season} />
        <h3>Styled for you</h3>
        <div className="pc-looks">
          {season.outfits.map((look) => (
            <div key={look.occasion} className="pc-look">
              <div className="pc-look-blocks" aria-hidden="true">
                {look.colours.map((c) => (
                  <span key={c.name} style={{ background: c.hex }} />
                ))}
              </div>
              <span className="pc-eyebrow">{look.occasion}</span>
              <h3>{look.title}</h3>
              <p>{look.pieces}</p>
              <p className="pc-fine">{look.colours.map((c) => c.name).join(" + ")}</p>
            </div>
          ))}
        </div>
      </Page>

      <Page id="capsule" at={at}>
        <Capsule key={season.id} season={season} />
        <h3>Already in your wardrobe</h3>
        {closet.length === 0 ? (
          <p>
            Your closet is empty. <Link href="/closet">Add a few pieces</Link> to see which already suit you.
          </p>
        ) : (
          <>
            <p>
              <strong>{great.length}</strong> of your {closet.length} pieces already sit close to your palette.
            </p>
            <ul className="pc-closet">
              {great.slice(0, 6).map(({ g, fit }) => (
                <li key={g.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.image} alt={g.name} />
                  <span>{g.name}</span>
                  <span className="pc-fine">like {fit.nearest.name}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        {gaps.length > 0 && (
          <>
            <h3>Worth finding second-hand</h3>
            <div className="pc-actions">
              {gaps.map((c) => (
                <Link key={c.hex} className="pc-btn pc-btn-quiet" href={`/thrift?q=${encodeURIComponent(`${c.name} top`)}&category=top&color=${encodeURIComponent(c.hex)}`}>
                  <span className="pc-swatch" style={{ background: c.hex }} aria-hidden="true" />
                  {c.name}
                </Link>
              ))}
            </div>
          </>
        )}
      </Page>

      <Page id="tryon" at={at}>
        <GarmentTryOn key={season.id} season={season} />
      </Page>

      <Page id="keep" at={at}>
        <p className="pc-lead">
          You are a {season.name}. Lead with {season.best.slice(0, 3).map((c) => c.name).join(", ")}; build on {season.neutrals.slice(0, 2).map((c) => c.name).join(" and ")}; be careful with{" "}
          {season.caution.slice(0, 3).map((c) => c.name).join(", ")}.
        </p>
        <ol className="pc-tips">
          {season.shopping.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
        <p className="pc-fine">
          Colour analysis is a styling convention, not a science. Lighting, camera processing, make-up, hair dye and screen calibration can all change the result. Wear what you love.
        </p>
        <h3 className="pc-noprint">Your style</h3>
        <div className="pc-actions pc-noprint" role="group" aria-label="Your aesthetics">
          {AESTHETICS.map((a) => (
            <button
              key={a}
              type="button"
              className="pc-btn pc-btn-quiet"
              aria-pressed={profile.aesthetics.includes(a)}
              onClick={() => void setProfile({ aesthetics: profile.aesthetics.includes(a) ? profile.aesthetics.filter((x) => x !== a) : [...profile.aesthetics, a] })}
            >
              {a}
            </button>
          ))}
        </div>

        <div className="pc-actions pc-noprint">
          <button
            type="button"
            className="pc-btn"
            disabled={applied}
            onClick={() => void setProfile({ paletteId: season.family, paletteSource: ai ? "ai" : "manual", usePaletteInPlanner: true })}
          >
            {applied ? "Added to your stylist" : "Use in my daily stylist"}
          </button>
          <button type="button" className="pc-btn pc-btn-quiet" onClick={() => downloadCard(season)}>
            Save colour card
          </button>
          <button type="button" className="pc-btn pc-btn-quiet" onClick={() => window.print()}>
            Print / save PDF
          </button>
          <button type="button" className="pc-btn pc-btn-quiet" onClick={onRestart}>
            Delete and start again
          </button>
        </div>
      </Page>

      <div className="pc-pager pc-noprint">
        <button type="button" className="pc-btn pc-btn-quiet" disabled={index === 0} onClick={() => setAt(PAGES[index - 1].id)}>
          Back
        </button>
        <span className="pc-fine">{index + 1} / {PAGES.length}</span>
        <button type="button" className="pc-btn" disabled={index === PAGES.length - 1} onClick={() => setAt(PAGES[index + 1].id)}>
          {index < PAGES.length - 1 ? `Next: ${PAGES[index + 1].tab}` : "The end"}
        </button>
      </div>
    </article>
  );
}
