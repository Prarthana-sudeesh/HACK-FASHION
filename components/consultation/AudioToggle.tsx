"use client";

import { useEffect, useState } from "react";
import { onSoundChange, soundEnabled, startSound, stopSound } from "@/lib/consultation/ambient";

/** Discreet sound control: a speaker icon with a tooltip. */
export function AudioToggle() {
  const [on, setOn] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setOn(soundEnabled());
    const unsubscribe = onSoundChange(setOn);
    return () => {
      unsubscribe();
      stopSound(); // leaving the consultation always silences it
    };
  }, []);

  async function toggle() {
    setFailed(false);
    if (on) return stopSound();
    if (!(await startSound())) setFailed(true);
  }

  const label = failed ? "Sound isn't available in this browser" : on ? "Sound on. Click to mute" : "Sound off. Click for music and chimes";

  return (
    <button type="button" className="pc-sound" aria-pressed={on} aria-label={label} data-tip={label} data-quiet onClick={() => void toggle()}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
        {on ? (
          <>
            <path className="pc-wave" d="M15.2 9.2a4 4 0 0 1 0 5.6" />
            <path className="pc-wave pc-wave-2" d="M17.8 6.8a7.5 7.5 0 0 1 0 10.4" />
          </>
        ) : (
          <path d="M16 9.5l5 5m0-5l-5 5" />
        )}
      </svg>
    </button>
  );
}
