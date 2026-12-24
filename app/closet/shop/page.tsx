"use client";

// Add from a shop screenshot. Paste, drop or pick a screenshot from any online
// shop. Gemini finds the pieces for sale (and reads the price), we cut each one
// out on the device, then show what it makes with the clothes you own. Keep it
// on a wishlist, or add it to the wardrobe once it's bought.

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SAMPLE_PRODUCTS, SAMPLE_PRODUCT_TAGS } from "@/data/sampleCloset";
import { useStore } from "@/components/Store";
import { ErrorNote, Notice, PageIntro, Section, Spinner, Swatch, money } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import { cropPiece, detectColour, prepareImage } from "@/lib/image";
import { mockTags } from "@/lib/mocks";
import { CATEGORIES, type Category, type Garment } from "@/lib/types";
import { firstImage, rankWishlist, wishFit } from "@/lib/wishlist";

type Piece = Garment & { done?: "wish" | "owned" };
type Phase = "pick" | "reading" | "review";

const EXAMPLE = SAMPLE_PRODUCTS[0];

function toGarment(p: Omit<Garment, "id" | "wears" | "createdAt" | "tagSource">, ai: boolean): Garment {
  return { ...p, id: crypto.randomUUID(), wears: 0, createdAt: new Date().toISOString(), tagSource: ai ? "ai" : "mock" };
}

export default function ShopScreenshotPage() {
  const { ready, closet, wishlist, addGarment, addWish, removeWish } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>("pick");
  const [shot, setShot] = useState<string | null>(null);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  const read = useCallback(async (src: File | string, sampleId?: string) => {
    setPhase("reading");
    setError(null);
    setNote(null);
    try {
      const photo = await prepareImage(src, 1280, 0.85);
      setShot(photo);
      let found: Garment[] | null = null;
      try {
        const r = await api.scan(photo, "shop");
        if (r.ok) {
          found = await Promise.all(
            r.items.map(async ({ box, ...tags }) => toGarment({ ...tags, image: await cropPiece(photo, box) }, true)),
          );
        }
      } catch (e) {
        if (e instanceof ApiError && e.code === "PASSCODE_REQUIRED") throw e;
      }
      if (found === null) {
        // No AI: keep the whole screenshot as one piece, tagged on the device.
        const sample = sampleId ? SAMPLE_PRODUCT_TAGS[sampleId] : undefined;
        const tags = sample ?? mockTags(await detectColour(photo), typeof src === "string" ? "" : src.name);
        const price = SAMPLE_PRODUCTS.find((s) => s.id === sampleId)?.price;
        found = [toGarment({ ...tags, price, image: await cropPiece(photo, [0, 0, 1, 1]) }, false)];
        setNote("The AI reader isn't on right now, so the whole screenshot became one piece. Check the name and type.");
      }
      setPieces(found);
      setPhase("review");
    } catch (e) {
      setError(
        e instanceof ApiError && e.code === "PASSCODE_REQUIRED"
          ? "This demo needs the passcode first. Enter it on any try-on panel, then try again."
          : "Couldn't read that screenshot. Try another one.",
      );
      setPhase("pick");
    }
  }, []);

  // Paste anywhere on the page (Cmd/Ctrl+V after taking a screenshot).
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (phase === "reading") return;
      const f = firstImage(e.clipboardData?.files);
      if (f) {
        e.preventDefault();
        void read(f);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [phase, read]);

  function patch(id: string, p: Partial<Piece>) {
    setPieces((l) => l.map((x) => (x.id === id ? { ...x, ...p } : x)));
  }

  async function keep(p: Piece, where: "wish" | "owned") {
    const { done: _done, ...g } = p;
    const item = { ...g, name: g.name.trim() || "New piece" };
    if (where === "wish") await addWish(item);
    else await addGarment({ ...item, id: crypto.randomUUID(), createdAt: new Date().toISOString() });
    patch(p.id, { done: where });
  }

  async function bought(g: Garment) {
    await addGarment({ ...g, id: crypto.randomUUID(), createdAt: new Date().toISOString() });
    await removeWish(g.id);
  }

  const fits = useMemo(() => new Map(pieces.map((p) => [p.id, wishFit(p, closet)])), [pieces, closet]);
  const ranked = useMemo(() => rankWishlist(wishlist, closet), [wishlist, closet]);

  if (!ready) return <Spinner label="Opening your wardrobe" />;

  return (
    <div className="shop">
      <PageIntro title="Add from a screenshot">Seen something in a shop? Paste the screenshot. See what it goes with first.</PageIntro>

      {phase === "pick" && (
        <Section title="Paste a screenshot" kicker="From any shop or app">
          {error && <ErrorNote>{error}</ErrorNote>}
          <div
            className={drag ? "shop-drop on" : "shop-drop"}
            role="button"
            tabIndex={0}
            onClick={() => input.current?.click()}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              const f = firstImage(e.dataTransfer.files);
              if (f) void read(f);
            }}
          >
            <span className="shop-drop-key">⌘V</span>
            <strong>Paste, drop or choose a screenshot</strong>
            <span className="muted small">A product page, a basket, a post. We find the clothes and read the price.</span>
          </div>
          <input
            ref={input}
            className="visually-hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void read(f);
            }}
          />
          <div className="row">
            <button type="button" className="btn btn-ghost btn-small" onClick={() => void read(EXAMPLE.image, EXAMPLE.id)}>
              Try an example
            </button>
          </div>
          <p className="muted small">The screenshot goes through our server to Google Gemini to find the clothes, and isn&apos;t kept. Only the cut-outs you save stay, on this device.</p>
        </Section>
      )}

      {phase === "reading" && (
        <Section title="Reading your screenshot" kicker="Finding the clothes">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shot && <img className="shop-shot" src={shot} alt="Your screenshot" />}
          <Spinner label="Finding the pieces for sale" />
        </Section>
      )}

      {phase === "review" && (
        <Section
          title={pieces.length ? `Found ${pieces.length} piece${pieces.length === 1 ? "" : "s"}` : "No clothes found"}
          kicker="Before you buy"
          actions={
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setPhase("pick")}>
              Another screenshot
            </button>
          }
        >
          {note && <Notice tone="warn">{note}</Notice>}
          {!pieces.length && <p className="muted">Try a screenshot where the product is large and clear.</p>}
          <ul className="shop-grid">
            {pieces.map((p) => {
              const fit = fits.get(p.id);
              return (
                <li key={p.id} className="shop-item">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.name} />
                  <input className="scan-name" aria-label="Name" value={p.name} onChange={(e) => patch(p.id, { name: e.target.value })} disabled={!!p.done} />
                  <div className="row scan-meta">
                    <Swatch hex={p.colorHex} name={p.colorName} size={16} />
                    <select aria-label="Type" value={p.category} onChange={(e) => patch(p.id, { category: e.target.value as Category })} disabled={!!p.done}>
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <label className="shop-price">
                      £
                      <input
                        aria-label="Price"
                        inputMode="decimal"
                        value={p.price ?? ""}
                        placeholder="price"
                        disabled={!!p.done}
                        onChange={(e) => patch(p.id, { price: Number(e.target.value) || undefined })}
                      />
                    </label>
                  </div>
                  {fit && (
                    <p className={fit.unlocked ? "shop-fit" : "shop-fit low"}>
                      <strong>{fit.unlocked}</strong> new outfit{fit.unlocked === 1 ? "" : "s"} with your clothes
                      {p.price && fit.unlocked ? <span className="muted"> · {money(p.price / fit.unlocked)} an outfit</span> : null}
                    </p>
                  )}
                  {fit?.lookalike && <p className="scan-flag">You have something like this: {fit.lookalike.name}</p>}
                  {p.done ? (
                    <p className="shop-done">{p.done === "wish" ? "Saved to your wishlist" : "Added to your wardrobe"}</p>
                  ) : (
                    <div className="row">
                      <button type="button" className="btn btn-primary btn-small" onClick={() => void keep(p, "wish")}>
                        Save to wishlist
                      </button>
                      <button type="button" className="btn btn-ghost btn-small" onClick={() => void keep(p, "owned")}>
                        I own it
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {ranked.length > 0 && (
        <Section title="My wishlist" kicker="Hardest-working buys first">
          <ul className="shop-grid">
            {ranked.map(({ item, fit }) => (
              <li key={item.id} className="shop-item">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image} alt={item.name} />
                <p className="shop-name">{item.name}</p>
                <p className="muted small">{item.price ? money(item.price) : "No price"}</p>
                <p className={fit.unlocked ? "shop-fit" : "shop-fit low"}>
                  <strong>{fit.unlocked}</strong> new outfit{fit.unlocked === 1 ? "" : "s"}
                </p>
                {fit.lookalike && <p className="scan-flag">Like your {fit.lookalike.name}</p>}
                <div className="row">
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => void bought(item)}>
                    I bought it
                  </button>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => void removeWish(item.id)}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <p className="muted small">
            Want the full check with try-on? <Link href="/closet/buy">Should I buy this?</Link>
          </p>
        </Section>
      )}
    </div>
  );
}
