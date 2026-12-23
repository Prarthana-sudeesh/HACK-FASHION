"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { GarmentCard } from "@/components/GarmentCard";
import { ImagePicker, type PickedImage } from "@/components/ImagePicker";
import { useStore } from "@/components/Store";
import { TagEditor } from "@/components/TagEditor";
import { ForgottenNudges } from "@/components/ForgottenNudges";
import { EmptyState, ErrorNote, Notice, PageIntro, ScoreBar, Section, SourceTag, Spinner, Swatch, money } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import { closetColourCompatibility, paletteFit } from "@/lib/colors";
import { costPerWear, versatility } from "@/lib/compatibility";
import { detectColour } from "@/lib/image";
import { mockTags } from "@/lib/mocks";
import { daysSinceWorn } from "@/lib/stylist";
import { CATEGORIES, type Category, type Garment, type GarmentTags } from "@/lib/types";

export default function ClosetPage() {
  const { ready, closet, addGarment, updateGarment, removeGarment, logWear, palette, profile, loadSamples, removeSamples } = useStore();
  const [filter, setFilter] = useState<Category | "all">("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ image: string; tags: GarmentTags; source: "ai" | "mock"; fallback?: string; price: string; secondHand: boolean } | null>(null);
  const [tagging, setTagging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<GarmentTags | null>(null);

  const vers = useMemo(() => versatility(closet), [closet]);
  const shown = closet.filter((g) => filter === "all" || g.category === filter);
  const current = closet.find((g) => g.id === selected) ?? null;

  async function onPick(p: PickedImage) {
    setTagging(true);
    setError(null);
    try {
      const colour = await detectColour(p.dataUrl);
      let tags: GarmentTags;
      let source: "ai" | "mock" = "mock";
      let fallback: string | undefined;
      try {
        const r = await api.tag(p.dataUrl, colour, p.name);
        tags = r.result;
        source = r.source;
        fallback = r.fallback;
      } catch (e) {
        if (e instanceof ApiError && e.code === "PASSCODE_REQUIRED") throw e;
        tags = mockTags(colour, p.name);
        fallback = "Couldn't reach the tagger: using on-device colour detection.";
      }
      setDraft({ image: p.dataUrl, tags, source, fallback, price: "", secondHand: false });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't tag that image.");
    } finally {
      setTagging(false);
    }
  }

  async function saveDraft() {
    if (!draft) return;
    const price = Number(draft.price);
    await addGarment({
      ...draft.tags,
      id: crypto.randomUUID(),
      image: draft.image,
      price: draft.price && price >= 0 ? price : undefined,
      wears: 0,
      createdAt: new Date().toISOString(),
      tagSource: draft.source === "ai" ? "ai" : "mock",
      secondHand: draft.secondHand,
    });
    setDraft(null);
  }

  if (!ready) return <Spinner label="Opening your closet" />;

  return (
    <div>
      <PageIntro title="My wardrobe">
        Add a photo. We tag it for you.
      </PageIntro>
      <ForgottenNudges />
      <div className="row" style={{ marginBottom: 16 }}>
        <Link href="/closet/scan" className="btn btn-primary">
          Add from my photos
        </Link>
        <Link href="/closet/shop" className="btn btn-ghost">
          Add from a screenshot
        </Link>
        <Link href="/closet/buy" className="btn btn-ghost">
          Should I buy this? →
        </Link>
        {closet.some((g) => g.sample) ? (
          <button className="btn btn-ghost" type="button" onClick={() => void removeSamples()}>
            Remove sample pieces
          </button>
        ) : (
          <button className="btn btn-ghost" type="button" onClick={() => void loadSamples()}>
            Load the sample closet
          </button>
        )}
      </div>

      <Section title="Add a piece" kicker="AI auto-tagging">
        {!draft && !tagging && <ImagePicker label="Upload a garment photo" help="Flat-lay or product photo on a plain background works best." onPick={(p) => void onPick(p)} />}
        {tagging && <Spinner label="Tagging your garment" />}
        {error && <ErrorNote>{error}</ErrorNote>}
        {draft && (
          <div className="grid grid-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={draft.image} alt="New garment" className="preview" />
            <div className="stack">
              <p className="row">
                <SourceTag source={draft.source} fallback={draft.fallback} /> <span className="muted small">Check the tags and change anything before saving.</span>
              </p>
              {draft.fallback && <p className="muted small">{draft.fallback}</p>}
              <TagEditor tags={draft.tags} onChange={(tags) => setDraft({ ...draft, tags })} />
              <div className="form-grid">
                <label htmlFor="new-price">Price ({profile.currency})</label>
                <input id="new-price" inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value.replace(/[^0-9.]/g, "") })} />
                <label htmlFor="new-sh">Second-hand</label>
                <input id="new-sh" type="checkbox" checked={draft.secondHand} onChange={(e) => setDraft({ ...draft, secondHand: e.target.checked })} />
              </div>
              <div className="row">
                <button className="btn btn-primary" type="button" onClick={() => void saveDraft()} disabled={!draft.tags.name.trim()}>
                  Save to closet
                </button>
                <button className="btn btn-ghost" type="button" onClick={() => setDraft(null)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </Section>

      {current && (
        <Section
          title={current.name}
          kicker="Piece details"
          actions={
            <button className="btn btn-ghost btn-small" type="button" onClick={() => setSelected(null)}>
              Close
            </button>
          }
        >
          <ItemDetail
            g={current}
            closet={closet}
            outfits={vers.get(current.id) ?? 0}
            maxOutfits={Math.max(1, ...vers.values())}
            currency={profile.currency}
            onWear={() => void logWear([current.id])}
            onRemove={() => {
              void removeGarment(current.id);
              setSelected(null);
            }}
            editing={editing}
            setEditing={setEditing}
            onSave={(t) => {
              void updateGarment({ ...current, ...t, tagSource: "manual" });
              setEditing(null);
            }}
            paletteNote={palette ? paletteFit(current.colorHex, palette).reason : undefined}
          />
        </Section>
      )}

      <Section title={`Closet (${closet.length})`}>
        <div className="chips" role="group" aria-label="Filter by category" style={{ marginBottom: 12 }}>
          {(["all", ...CATEGORIES] as const).map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={filter === c} onClick={() => setFilter(c)}>
              {c}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <EmptyState title="Nothing here yet" action={<button className="btn" type="button" onClick={() => void loadSamples()}>Load the sample closet</button>}>
            Upload a photo above to add your first piece.
          </EmptyState>
        ) : (
          <div className="grid grid-cards">
            {shown.map((g) => (
              <GarmentCard
                key={g.id}
                g={g}
                pressed={selected === g.id}
                onClick={() => {
                  setSelected(g.id);
                  setEditing(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                extra={<span className="garment-meta">{vers.get(g.id) ?? 0} outfits</span>}
              />
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

function ItemDetail(props: {
  g: Garment;
  closet: Garment[];
  outfits: number;
  maxOutfits: number;
  currency: string;
  onWear: () => void;
  onRemove: () => void;
  editing: GarmentTags | null;
  setEditing: (t: GarmentTags | null) => void;
  onSave: (t: GarmentTags) => void;
  paletteNote?: string;
}) {
  const { g, closet, outfits, currency, editing, setEditing } = props;
  const compat = closetColourCompatibility(g, closet);
  const cpw = costPerWear(g.price, g.wears);
  const days = daysSinceWorn(g, new Date());
  const max = props.maxOutfits;
  return (
    <div className="grid grid-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={g.image} alt={g.name} className="preview" />
      <div className="stack">
        {editing ? (
          <>
            <TagEditor tags={editing} onChange={setEditing} />
            <div className="row">
              <button className="btn btn-primary" type="button" onClick={() => props.onSave(editing)}>
                Save changes
              </button>
              <button className="btn btn-ghost" type="button" onClick={() => setEditing(null)}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="row small">
              <Swatch hex={g.colorHex} name={g.colorName} /> · {g.category} · {g.pattern} · warmth {g.warmth}/5
            </p>
            <p className="small">
              Style: {g.styles.join(", ") || "–"} · Occasions: {g.occasions.join(", ") || "–"}
            </p>
            <ScoreBar label={`Versatility: in ${outfits} valid outfits`} value={outfits} max={max} />
            <ScoreBar label="Colour compatibility with your closet" value={compat.score * 100} />
            <p className="muted small">{compat.reason}</p>
            {props.paletteNote && <p className="muted small">Palette: {props.paletteNote}.</p>}
            <p className="small">
              Worn {g.wears} time{g.wears === 1 ? "" : "s"}
              {days !== null ? `, last ${days === 0 ? "today" : `${days} days ago`}` : ", never logged"} · Cost per wear: <strong>{money(cpw, currency)}</strong>
            </p>
            {outfits === 0 && <Notice tone="warn">This piece isn&apos;t in any complete outfit yet: try the Occasion Switcher, or check what it needs in Thrift.</Notice>}
            <div className="row">
              <button className="btn" type="button" onClick={props.onWear}>
                I wore this today
              </button>
              <button className="btn btn-ghost" type="button" onClick={() => setEditing({ name: g.name, category: g.category, colorHex: g.colorHex, colorName: g.colorName, pattern: g.pattern, styles: g.styles, occasions: g.occasions, warmth: g.warmth })}>
                Edit tags
              </button>
              <Link className="btn btn-ghost" href={`/thrift?garment=${encodeURIComponent(g.id)}`}>
                Find a thrifted version
              </Link>
              <button className="btn btn-ghost" type="button" onClick={props.onRemove}>
                Remove
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
