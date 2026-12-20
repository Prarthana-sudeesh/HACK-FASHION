"use client";

// The studio's moving set: room theme, print backdrop, drifting colour,
// floating props and a trailing cursor. All of it is decorative.

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { roomForPath, type Prop } from "@/lib/rooms";
import { useStudioSettings } from "@/lib/studioSettings";
import { Print } from "./Print";
import { PropArt } from "./Props";

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

function CursorTrail() {
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) return;
    const el = ring.current;
    if (!el) return;
    let x = -100, y = -100, tx = -100, ty = -100, frame = 0;
    const move = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      const hot = (e.target as Element | null)?.closest?.("a, button, input, select, textarea, label, [role=button]");
      el.dataset.hot = hot ? "1" : "";
      el.dataset.on = "1";
    };
    const leave = () => (el.dataset.on = "");
    const down = () => (el.dataset.down = "1");
    const up = () => (el.dataset.down = "");
    const tick = () => {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);
  return (
    <div ref={ring} className="cursor-trail" aria-hidden="true">
      <span />
    </div>
  );
}

function RingText({ text }: { text: string }) {
  const full = (text.repeat(Math.max(1, Math.ceil(64 / text.length)))).toUpperCase();
  return (
    <svg className="ring-text" viewBox="0 0 220 220" aria-hidden="true" focusable="false">
      <defs>
        <path id="ring-path" d="M110 110 m-96 0 a96 96 0 1 1 192 0 a96 96 0 1 1 -192 0" />
      </defs>
      <text>
        <textPath href="#ring-path" textLength="600" lengthAdjust="spacing">
          {full}
        </textPath>
      </text>
    </svg>
  );
}

export function StudioDecor() {
  const path = usePathname();
  const room = roomForPath(path);
  const [settings] = useStudioSettings();
  const reduced = useReducedMotion();
  const motion = settings.motion && !reduced;

  // Theme: resolve "system" and follow the OS while it's selected.
  useEffect(() => {
    const html = document.documentElement;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => (html.dataset.theme = settings.theme === "system" ? (mq.matches ? "dark" : "light") : settings.theme);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.dataset.room = room?.id ?? "studio";
  }, [room?.id]);

  useEffect(() => {
    document.documentElement.dataset.motion = motion ? "on" : "off";
  }, [motion]);

  const backdrop = settings.backdrop === "room" ? (room?.print ?? "pinstripe") : settings.backdrop;
  const props: Prop[] = room ? [room.prop === "heel" ? "sunglasses" : "heel", room.prop] : ["heel", "hanger"];

  return (
    <>
      <div className="studio-set" aria-hidden="true">
        {backdrop !== "none" && <Print id={backdrop} className="studio-backdrop" />}
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
        <div className="float-prop float-left" key={`l-${props[0]}`}>
          <PropArt prop={props[0]} size={130} />
        </div>
        <div className="float-prop float-right" key={`r-${props[1]}`}>
          <RingText text={room ? `${room.name} · Room ${room.number} · ` : "FitCheck Studio · Try it on · "} />
          <PropArt prop={props[1]} size={150} />
        </div>
      </div>
      {motion && settings.cursor && <CursorTrail />}
    </>
  );
}
