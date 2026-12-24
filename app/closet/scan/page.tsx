"use client";

// Build the digital closet from camera-roll photos. The person agrees first,
// then picks photos with the phone's own picker (we only ever see the photos
// they tick). Each photo goes through our server to Gemini, which finds the
// clothes and boxes them; we cut each piece out on the device, flag what's
// already in the closet, and the person chooses what to add.

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { useStore } from "@/components/Store";
import { ErrorNote, Notice, PageIntro, Section, Swatch } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import { cropPiece, detectColour, prepareImage } from "@/lib/image";
import { mockTags } from "@/lib/mocks";
import { alreadyOwned, mergeRepeats } from "@/lib/scan";
import { CATEGORIES, type Category, type GarmentTags } from "@/lib/types";

const MAX_PHOTOS = 20;

type Found = GarmentTags & { id: string; image: string; keep: boolean; seen: number; owned?: string };
type Phase = "consent" | "pick" | "scanning" | "review" | "done";

export default function ScanPage() {
  const { closet, addGarment } = useStore();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>("consent");
  const [adult, setAdult] = useState(false);
  const [agree, setAgree] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [found, setFound] = useState<Found[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(0);

  async function scan(files: File[]) {
    const list = files.slice(0, MAX_PHOTOS);
    setPhase("scanning");
    setError(null);
    setProgress({ done: 0, total: list.length });
    const raw: Omit<Found, "keep" | "seen" | "owned">[] = [];
    const skipped: string[] = [];
    let offline = false;

    let done = 0;
    let stop = false;
    const one = async (file: File) => {
      try {
        const photo = await prepareImage(file, 1024, 0.85);
        let items: (GarmentTags & { box: [number, number, number, number] })[] | null = null;
        try {
          const r = await api.scan(photo);
          if (r.ok) items = r.items;
          else offline = true;
        } catch (e) {
          if (e instanceof ApiError && e.code === "PASSCODE_REQUIRED") throw e;
          offline = true;
        }
        if (items === null) {
          // No AI available: keep the whole photo as one piece, tagged on the device.
          const colour = await detectColour(photo);
          raw.push({ ...mockTags(colour, file.name), id: crypto.randomUUID(), image: await cropPiece(photo, [0, 0, 1, 1]) });
        } else if (items.length === 0) {
          skipped.push(file.name);
        } else {
          for (const it of items) {
            const { box, ...tags } = it;
            raw.push({ ...tags, id: crypto.randomUUID(), image: await cropPiece(photo, box) });
          }
        }
      } catch (e) {
        if (e instanceof ApiError && e.code === "PASSCODE_REQUIRED") {
          stop = true;
          return;
        }
        skipped.push(file.name);
      }
      done += 1;
      setProgress({ done, total: list.length });
    };

    // Three photos at a time: much quicker than one by one, and gentle on the rate limit.
    const queue = [...list];
    await Promise.all(
      Array.from({ length: Math.min(3, queue.length) }, async () => {
        for (let f = queue.shift(); f && !stop; f = queue.shift()) await one(f);
      }),
    );
    if (stop) {
      setError("This demo needs the passcode first. Enter it on any try-on panel, then scan again.");
      setPhase("pick");
      return;
    }

    const merged = mergeRepeats(raw).map(({ item, seen }) => {
      const owned = alreadyOwned(item, closet);
      return { ...item, seen, owned: owned?.name, keep: !owned };
    });
    const n: string[] = [];
    if (files.length > MAX_PHOTOS) n.push(`Scanned the first ${MAX_PHOTOS} photos.`);
    if (offline) n.push("The AI scan wasn't available for some photos, so each of those became one piece, tagged on your device. Check them before adding.");
    if (skipped.length) n.push(`No clear clothes found in ${skipped.length} photo${skipped.length === 1 ? "" : "s"}.`);
    setNotes(n);
    setFound(merged);
    setPhase("review");
  }

  function patch(id: string, p: Partial<Found>) {
    setFound((f) => f.map((x) => (x.id === id ? { ...x, ...p } : x)));
  }

  async function addChosen() {
    const chosen = found.filter((f) => f.keep && f.name.trim());
    const now = new Date().toISOString();
    for (const f of chosen) {
      await addGarment({
        id: crypto.randomUUID(),
        name: f.name.trim(),
        category: f.category,
        colorHex: f.colorHex,
        colorName: f.colorName,
        pattern: f.pattern,
        styles: f.styles,
        occasions: f.occasions,
        warmth: f.warmth,
        image: f.image,
        wears: 0,
        createdAt: now,
        tagSource: "ai",
      });
    }
    setAdded(chosen.length);
    setPhase("done");
  }

  const keepCount = found.filter((f) => f.keep).length;

  return (
    <div className="scan">
      <PageIntro title="Add from your photos">Pick photos of outfits you&apos;ve worn. We find each piece and add it to your wardrobe.</PageIntro>

      {phase === "consent" && (
        <Section title="Before we look" kicker="Your photos, your choice">
          <ul className="scan-terms">
            <li>
              <strong>You choose the photos.</strong> Your phone&apos;s own picker opens and we only see the ones you tick, never the rest of your camera roll.
            </li>
            <li>
              <strong>AI finds the clothes.</strong> Each photo goes through our server to Google Gemini to spot the pieces. It looks at the clothes only, never at who is wearing them.
            </li>
            <li>
              <strong>Nothing is kept.</strong> We don&apos;t store your photos. Only the cut-out of each piece you choose to add is saved, on this device.
            </li>
            <li>
              <strong>Only you.</strong> Use photos of yourself. Please don&apos;t pick photos of children.
            </li>
          </ul>
          <label className="scan-check">
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
            <span>I&apos;m 18 or over and the photos are of me.</span>
          </label>
          <label className="scan-check">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>I agree to my chosen photos being analysed by AI to find my clothes.</span>
          </label>
          <div className="row">
            <button type="button" className="btn btn-primary" disabled={!adult || !agree} onClick={() => setPhase("pick")}>
              I agree, choose photos
            </button>
            <Link href="/closet" className="btn btn-ghost">
              Not now
            </Link>
          </div>
        </Section>
      )}

      {phase === "pick" && (
        <Section title="Choose your photos" kicker={`Up to ${MAX_PHOTOS} at a time`}>
          <p className="muted">Full outfits work best: a mirror selfie, a holiday photo, a flat-lay. One person per photo.</p>
          {error && <ErrorNote>{error}</ErrorNote>}
          <input
            ref={input}
            id={inputId}
            className="visually-hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = "";
              if (files.length) void scan(files);
            }}
          />
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={() => input.current?.click()}>
              Open my camera roll
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setPhase("consent")}>
              Back
            </button>
          </div>
        </Section>
      )}

      {phase === "scanning" && (
        <Section title="Finding your clothes" kicker={`${progress.done} of ${progress.total} photos done`}>
          <div className="scan-bar" role="progressbar" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done}>
            <i style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} />
          </div>
          <p className="muted small">Each photo takes a few seconds. Keep this page open.</p>
        </Section>
      )}

      {phase === "review" && (
        <Section
          title={found.length ? `We found ${found.length} piece${found.length === 1 ? "" : "s"}` : "No clothes found"}
          kicker="Check and choose"
          actions={
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setPhase("pick")}>
              Scan more photos
            </button>
          }
        >
          {notes.map((n) => (
            <Notice key={n} tone="warn">
              {n}
            </Notice>
          ))}
          <ul className="scan-grid">
            {found.map((f) => (
              <li key={f.id} className={f.keep ? "scan-item on" : "scan-item"}>
                <label className="scan-pick">
                  <input type="checkbox" checked={f.keep} onChange={(e) => patch(f.id, { keep: e.target.checked })} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.image} alt={f.name} />
                </label>
                <input className="scan-name" aria-label="Name" value={f.name} onChange={(e) => patch(f.id, { name: e.target.value })} />
                <div className="row scan-meta">
                  <Swatch hex={f.colorHex} name={f.colorName} size={16} />
                  <select aria-label="Type" value={f.category} onChange={(e) => patch(f.id, { category: e.target.value as Category })}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                {f.owned && <p className="scan-flag">Looks like your {f.owned}</p>}
                {f.seen > 1 && <p className="scan-flag">In {f.seen} photos</p>}
              </li>
            ))}
          </ul>
          <div className="row">
            <button type="button" className="btn btn-primary" disabled={!keepCount} onClick={() => void addChosen()}>
              Add {keepCount} to my wardrobe
            </button>
          </div>
        </Section>
      )}

      {phase === "done" && (
        <Section title={`${added} piece${added === 1 ? "" : "s"} added`} kicker="Your wardrobe">
          <p>Now see what they make together.</p>
          <div className="row">
            <Link href="/plan" className="btn btn-primary">
              Plan my week
            </Link>
            <Link href="/closet" className="btn btn-ghost">
              See my wardrobe
            </Link>
            <button type="button" className="btn btn-ghost" onClick={() => setPhase("pick")}>
              Scan more photos
            </button>
          </div>
        </Section>
      )}
    </div>
  );
}
