"use client";

import { useId, useState, type ReactNode } from "react";
import { prepareImage } from "@/lib/image";
import { ErrorNote, Spinner } from "./ui";

export interface PickedImage {
  dataUrl: string;
  /** File name (or sample id), a hint for tagging. */
  name: string;
  sampleId?: string;
}

export function ImagePicker({
  label,
  help,
  onPick,
  samples = [],
  children,
}: {
  label: string;
  help?: ReactNode;
  onPick: (img: PickedImage) => void;
  samples?: { id: string; label: string; image: string }[];
  children?: ReactNode;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  async function handle(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      onPick({ dataUrl: await prepareImage(file), name: file.name });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that image.");
    } finally {
      setBusy(false);
    }
  }

  async function pickSample(s: { id: string; label: string; image: string }) {
    setBusy(true);
    setError(null);
    try {
      onPick({ dataUrl: await prepareImage(s.image), name: s.label, sampleId: s.id });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load the sample.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="picker">
      <label
        htmlFor={id}
        className={`dropzone ${drag ? "dropzone-on" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void handle(e.dataTransfer.files[0]);
        }}
      >
        <span className="dropzone-title">{label}</span>
        <span className="muted">Drop a JPEG or PNG here, or click to choose</span>
        {help && <span className="muted small">{help}</span>}
        <input id={id} type="file" accept="image/jpeg,image/png" className="visually-hidden" onChange={(e) => void handle(e.target.files?.[0])} />
      </label>
      {samples.length > 0 && (
        <div className="samples" aria-label="Or try a sample">
          <span className="muted small">Or try a sample:</span>
          {samples.map((s) => (
            <button key={s.id} type="button" className="sample-btn" onClick={() => void pickSample(s)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt="" width={44} height={50} />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
      )}
      {busy && <Spinner label="Preparing image" />}
      {error && <ErrorNote>{error}</ErrorNote>}
      {children}
    </div>
  );
}
