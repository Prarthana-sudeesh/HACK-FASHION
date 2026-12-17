"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { ImagePicker, type PickedImage } from "@/components/ImagePicker";
import { ShopLinks } from "@/components/ShopLinks";
import { useStore } from "@/components/Store";
import { SustainabilityPanel } from "@/components/SustainabilityPanel";
import { TryOnPanel } from "@/components/TryOnPanel";
import { Notice, OutfitStrip, PageIntro, Section, Spinner, Swatch } from "@/components/ui";
import { normaliseHex, paletteFit } from "@/lib/colors";
import { compatibilityReport } from "@/lib/compatibility";
import { detectColour } from "@/lib/image";
import { type ShoppingQuery, queryFromGarment } from "@/lib/shopping";
import { CATEGORIES, PATTERNS, type Category, type Garment, type Pattern } from "@/lib/types";

export default function ThriftPage() {
  return (
    <Suspense fallback={<Spinner label="Loading" />}>
      <Thrift />
    </Suspense>
  );
}

function Thrift() {
  const params = useSearchParams();
  const { ready, closet, palette, inspirations, addGarment } = useStore();
  const fromGarment = closet.find((g) => g.id === params.get("garment"));
  const initial: ShoppingQuery = fromGarment
    ? queryFromGarment(fromGarment, "thrift")
    : {
        description: params.get("q") ?? "camel wool coat",
        category: (CATEGORIES as readonly string[]).includes(params.get("category") ?? "") ? (params.get("category") as Category) : "outerwear",
        colorHex: params.get("color") ? normaliseHex(params.get("color") ?? "") : "#c19a6b",
        pattern: (PATTERNS as readonly string[]).includes(params.get("pattern") ?? "") ? (params.get("pattern") as Pattern) : "solid",
        kind: "thrift",
      };
  const [q, setQ] = useState<ShoppingQuery>(initial);
  const [submitted, setSubmitted] = useState<ShoppingQuery>(initial);
  const [found, setFound] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Thrift compatibility reuses the Wardrobe Compatibility Score on a virtual piece.
  const virtual: Garment = useMemo(
    () => ({
      id: "candidate-thrift",
      name: submitted.description,
      category: submitted.category,
      colorHex: submitted.colorHex ?? "#808080",
      colorName: submitted.description,
      pattern: submitted.pattern ?? "solid",
      styles: [],
      occasions: fromGarment?.occasions ?? ["casual", "university", "work"],
      warmth: fromGarment?.warmth ?? (submitted.category === "outerwear" ? 4 : 2),
      wears: 0,
      createdAt: new Date().toISOString(),
      image: found ?? fromGarment?.image ?? "",
      tagSource: "manual",
      secondHand: true,
    }),
    [submitted, fromGarment, found],
  );
  const owned = closet.filter((g) => g.id !== fromGarment?.id);
  const report = useMemo(() => compatibilityReport(virtual, owned), [virtual, owned]);
  const secondHandCount = closet.filter((g) => g.secondHand).map((g) => g.category);

  async function onFound(p: PickedImage) {
    setFound(p.dataUrl);
    setSaved(false);
    const hex = await detectColour(p.dataUrl);
    setSubmitted((s) => ({ ...s, colorHex: hex }));
  }

  if (!ready) return <Spinner label="Loading" />;

  return (
    <div>
      <PageIntro title="Conscious finds">
        Get targeted second-hand searches for any piece, check it fits your closet before you buy, and see what buying pre-loved saves.
      </PageIntro>

      <Section title="What are you looking for?" kicker="Thrift discovery">
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted({ ...q, kind: "thrift" });
          }}
        >
          <label htmlFor="desc">Description</label>
          <input id="desc" value={q.description} maxLength={120} onChange={(e) => setQ({ ...q, description: e.target.value })} />
          <label htmlFor="cat">Category</label>
          <select id="cat" value={q.category} onChange={(e) => setQ({ ...q, category: e.target.value as Category })}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <label htmlFor="col">Colour</label>
          <input id="col" type="color" value={q.colorHex ?? "#808080"} onChange={(e) => setQ({ ...q, colorHex: e.target.value })} />
          <span />
          <button type="submit" className="btn btn-primary">
            Find it second-hand
          </button>
        </form>
        {closet.length > 0 && (
          <p className="small muted" style={{ marginTop: 10 }}>
            Or start from a piece you own:{" "}
            <select
              aria-label="Start from a piece you own"
              value=""
              onChange={(e) => {
                const g = closet.find((x) => x.id === e.target.value);
                if (g) {
                  const nq = queryFromGarment(g, "thrift");
                  setQ(nq);
                  setSubmitted(nq);
                }
              }}
            >
              <option value="">Choose…</option>
              {closet.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            {inspirations[0] && " · or open Inspire for your latest shopping list."}
          </p>
        )}
      </Section>

      <div className="grid grid-2">
        <Section title="Second-hand searches" kicker="Vintage alternatives">
          <p className="row small">
            <Swatch hex={submitted.colorHex ?? "#808080"} name={submitted.description} />
          </p>
          <ShopLinks query={submitted} />
          <Notice>We never scrape these sites or show prices we didn&apos;t fetch from an official API: compare on site.</Notice>
        </Section>

        <Section title="Thrift compatibility" kicker="Before you buy">
          <p className="bigscore">
            {report.score}
            <span className="muted small"> /100</span>
          </p>
          <ul className="small">
            {report.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          {palette && submitted.colorHex && <p className="small">Palette: {paletteFit(submitted.colorHex, palette).reason}.</p>}
          {report.exampleOutfits[0] && (
            <>
              <p className="small muted">Example outfit with your pieces:</p>
              <OutfitStrip garments={report.exampleOutfits[0].filter((g) => g.id !== virtual.id)} size={56} />
            </>
          )}
        </Section>
      </div>

      <Section title="Found one? See it on you" kicker="Try-on">
        <p className="muted small">
          Listing photos belong to the seller, so we don&apos;t fetch them. Save the listing&apos;s product photo (or take one in the shop) and upload it here.
        </p>
        {!found ? (
          <ImagePicker label="Upload the item's photo" onPick={(p) => void onFound(p)} />
        ) : (
          <div className="stack">
            <TryOnPanel garments={report.exampleOutfits[0] ?? [virtual]} label={`Thrifted: ${virtual.name}`} source="thrift" />
            <div className="row">
              <button
                type="button"
                className="btn"
                disabled={saved}
                onClick={() => {
                  void addGarment({ ...virtual, id: crypto.randomUUID(), colorName: virtual.colorName.slice(0, 40) });
                  setSaved(true);
                }}
              >
                {saved ? "Added as second-hand" : "I bought it: add to closet as second-hand"}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setFound(null)}>
                Use a different photo
              </button>
            </div>
          </div>
        )}
      </Section>

      <div className="grid grid-2">
        <SustainabilityPanel categories={[submitted.category]} title={`Buying this ${submitted.category} second-hand`} />
        {secondHandCount.length > 0 ? (
          <SustainabilityPanel categories={secondHandCount} title={`Your ${secondHandCount.length} second-hand piece(s) so far`} />
        ) : (
          <div className="card">
            <h3>Your second-hand total</h3>
            <p className="muted small">Mark pieces as second-hand when you add them, and your running savings appear here and in Insights.</p>
          </div>
        )}
      </div>
    </div>
  );
}
