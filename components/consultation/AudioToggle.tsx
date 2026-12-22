"use client";

import { useEffect, useState } from "react";
import { ambientPlaying, startAmbient, stopAmbient } from "@/lib/consultation/ambient";

/** Opt-in ambient sound. Off by default; the visitor must press it. */
export function AudioToggle() {
  const [on, setOn] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => () => stopAmbient(), []);

  async function toggle() {
    setError(false);
    if (on || ambientPlaying()) {
      stopAmbient();
      setOn(false);
      return;
    }
    try {
      await startAmbient();
      setOn(true);
    } catch {
      setError(true);
    }
  }

  return (
    <button type="button" className="pc-audio" aria-pressed={on} onClick={() => void toggle()} title={on ? "Turn sound off" : "Turn ambient sound on"}>
      <span className={`pc-audio-bars ${on ? "pc-audio-on" : ""}`} aria-hidden="true">
        <i /><i /><i /><i />
      </span>
      <span>{error ? "Sound unavailable" : on ? "Sound on" : "Sound off"}</span>
    </button>
  );
}
