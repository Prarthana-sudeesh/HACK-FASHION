"use client";

// A dress-up character for mock mode: each garment drops onto the figure in
// turn, drawn in the garment's own colour and pattern. Decorative preview only;
// a real try-on uses the person's photo through Clothsy.

import { useEffect, useId, useState, type ReactNode } from "react";
import type { Garment, Pattern } from "@/lib/types";

export const SKIN = ["#f6d6bd", "#e9b994", "#c98d64", "#8d5a3b", "#5a3823"];
export const HAIR_COLOURS = ["#1b1411", "#5b3a24", "#b77b3f", "#e6c27a", "#c0392b"];
const HAIR_STYLES = ["bob", "long", "bun"] as const;
type HairStyle = (typeof HAIR_STYLES)[number];

export interface Look {
  skin: number;
  hair: number;
  style: HairStyle;
}

const LOOK_KEY = "fitcheck-avatar";
const DEFAULT_LOOK: Look = { skin: 1, hair: 0, style: "bob" };

const LOOK_EVENT = "fitcheck-avatar-change";

function loadLook(): Look {
  try {
    const v = JSON.parse(localStorage.getItem(LOOK_KEY) ?? "{}") as Partial<Look>;
    return {
      skin: typeof v.skin === "number" && SKIN[v.skin] ? v.skin : DEFAULT_LOOK.skin,
      hair: typeof v.hair === "number" && HAIR_COLOURS[v.hair] ? v.hair : DEFAULT_LOOK.hair,
      style: HAIR_STYLES.includes(v.style as HairStyle) ? (v.style as HairStyle) : DEFAULT_LOOK.style,
    };
  } catch {
    return DEFAULT_LOOK;
  }
}

/** Darken (amt < 0) or lighten (amt > 0) a hex colour. */
export function shade(hex: string, amt: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

function PatternDef({ id, pattern, color }: { id: string; pattern: Pattern; color: string }) {
  const dark = shade(color, -0.35);
  const light = shade(color, 0.45);
  const body = (() => {
    switch (pattern) {
      case "striped":
        return <rect width="10" height="4" fill={dark} />;
      case "checked":
        return <><rect width="5" height="10" fill={dark} opacity=".45" /><rect width="10" height="5" fill={dark} opacity=".45" /></>;
      case "floral":
        return <><circle cx="3" cy="3" r="1.8" fill={light} /><circle cx="8" cy="8" r="1.4" fill={dark} /></>;
      case "animal":
        return <><ellipse cx="3" cy="3" rx="2.2" ry="1.6" fill="none" stroke={dark} strokeWidth="1.1" strokeDasharray="3 1.5" /><circle cx="8" cy="7.5" r="1" fill={dark} /></>;
      case "graphic":
      case "print":
        return <path d="M0 10 L5 0 L10 10" fill="none" stroke={light} strokeWidth="1.2" />;
      case "textured":
        return <path d="M0 2 L2 0 M5 10 L10 5 M0 7 L7 0" stroke={dark} strokeWidth=".7" opacity=".6" />;
      default:
        return null;
    }
  })();
  return (
    <pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse">
      <rect width="10" height="10" fill={color} />
      {body}
    </pattern>
  );
}

type Shape = (fill: string, line: string) => ReactNode;

const isSkirt = (g: Garment) => /skirt/i.test(g.name);
const isShorts = (g: Garment) => /short(s)?\b/i.test(g.name) && !/sleeve/i.test(g.name);

function garmentShape(g: Garment): Shape | null {
  switch (g.category) {
    case "bottom":
      if (isSkirt(g)) return (f, l) => <path d="M74 192 H126 L140 290 H60 Z" fill={f} stroke={l} strokeWidth="2" strokeLinejoin="round" />;
      if (isShorts(g)) return (f, l) => <path d="M74 192 H126 L130 252 H103 L100 222 L97 252 H70 Z" fill={f} stroke={l} strokeWidth="2" strokeLinejoin="round" />;
      return (f, l) => <path d="M74 192 H126 L126 358 H104 L100 226 L96 358 H74 Z" fill={f} stroke={l} strokeWidth="2" strokeLinejoin="round" />;
    case "top":
      return (f, l) => (
        <path d="M70 104 Q100 96 130 104 L150 140 L138 148 L127 132 L126 202 H74 L73 132 L62 148 L50 140 Z" fill={f} stroke={l} strokeWidth="2" strokeLinejoin="round" />
      );
    case "dress":
      return (f, l) => (
        <path d="M76 104 Q100 112 124 104 L128 140 L126 196 L146 304 H54 L74 196 L72 140 Z" fill={f} stroke={l} strokeWidth="2" strokeLinejoin="round" />
      );
    case "outerwear":
      return (f, l) => (
        <g stroke={l} strokeWidth="2" strokeLinejoin="round" fill={f}>
          <path d="M70 102 L94 104 L92 250 H66 L70 140 L58 226 H46 L56 130 Z" />
          <path d="M130 102 L106 104 L108 250 H134 L130 140 L142 226 H154 L144 130 Z" />
          <path d="M94 104 L86 140 L92 150 M106 104 L114 140 L108 150" fill="none" />
        </g>
      );
    case "shoes":
      return (f, l) => (
        <g fill={f} stroke={l} strokeWidth="2">
          <path d="M72 356 H98 V370 Q98 376 92 376 H70 Q64 376 66 368 Z" />
          <path d="M102 356 H128 L134 368 Q136 376 130 376 H108 Q102 376 102 370 Z" />
        </g>
      );
    default:
      return null;
  }
}

const LAYER_ORDER: Garment["category"][] = ["bottom", "dress", "top", "shoes", "outerwear"];

export function useLook(): [Look, (patch: Partial<Look>) => void] {
  const [look, setLook] = useState<Look>(DEFAULT_LOOK);
  useEffect(() => {
    const on = () => setLook(loadLook());
    on();
    window.addEventListener(LOOK_EVENT, on);
    return () => window.removeEventListener(LOOK_EVENT, on);
  }, []);
  const save = (patch: Partial<Look>) => {
    localStorage.setItem(LOOK_KEY, JSON.stringify({ ...loadLook(), ...patch }));
    window.dispatchEvent(new Event(LOOK_EVENT));
  };
  return [look, save];
}

export function DressUpAvatar({ garments, label, play = 0 }: { garments: Garment[]; label: string; play?: number }) {
  const uid = useId().replace(/:/g, "");
  const [look] = useLook();

  const layers = LAYER_ORDER.flatMap((c) => garments.filter((g) => g.category === c));
  const skin = SKIN[look.skin];
  const skinLine = shade(skin, -0.3);
  const hair = HAIR_COLOURS[look.hair];

  return (
    <div className="avatar">
      <svg viewBox="0 0 200 400" className="avatar-svg" role="img" aria-label={`Dress-up character wearing ${label}`} key={play}>
        <defs>
          {layers.map((g, i) => (
            <PatternDef key={g.id} id={`${uid}-${i}`} pattern={g.pattern} color={g.colorHex} />
          ))}
        </defs>
        <ellipse cx="100" cy="382" rx="58" ry="8" fill="#000" opacity=".08" />
        <g className="avatar-body">
          {look.style === "long" && <path d="M70 52 Q66 120 78 150 H122 Q134 120 130 52 Z" fill={hair} />}
          {/* legs, arms, torso, neck, head */}
          <path d="M76 200 H98 L97 360 H78 Z M102 200 H124 L122 360 H103 Z" fill={skin} stroke={skinLine} strokeWidth="1.5" />
          <path d="M70 106 L52 136 L48 226 Q50 234 56 230 L62 142 L74 124 Z" fill={skin} stroke={skinLine} strokeWidth="1.5" />
          <path d="M130 106 L148 136 L152 226 Q150 234 144 230 L138 142 L126 124 Z" fill={skin} stroke={skinLine} strokeWidth="1.5" />
          <path d="M70 104 Q100 96 130 104 L126 196 Q128 206 124 212 H76 Q72 206 74 196 Z" fill={skin} stroke={skinLine} strokeWidth="1.5" />
          <rect x="92" y="80" width="16" height="26" fill={skin} />
          <ellipse cx="100" cy="58" rx="25" ry="29" fill={skin} stroke={skinLine} strokeWidth="1.5" />
          <g className="avatar-eyes">
            <ellipse cx="91" cy="60" rx="2.6" ry="3.4" fill="#1b1411" />
            <ellipse cx="109" cy="60" rx="2.6" ry="3.4" fill="#1b1411" />
          </g>
          <circle cx="85" cy="69" r="4" fill="#ff8a9a" opacity=".35" />
          <circle cx="115" cy="69" r="4" fill="#ff8a9a" opacity=".35" />
          <path d="M94 73 Q100 78 106 73" fill="none" stroke="#7a3b3b" strokeWidth="1.8" strokeLinecap="round" />
          {/* hair on top */}
          {look.style === "bob" && <path d="M74 64 Q70 26 100 26 Q130 26 126 64 L124 80 Q122 50 104 42 Q92 52 76 54 L76 80 Z" fill={hair} />}
          {look.style === "long" && <path d="M75 60 Q72 26 100 26 Q128 26 125 60 Q118 40 100 40 Q84 42 75 60 Z" fill={hair} />}
          {look.style === "bun" && (
            <>
              <circle cx="100" cy="22" r="12" fill={hair} />
              <path d="M75 58 Q74 28 100 28 Q126 28 125 58 Q116 40 100 40 Q84 40 75 58 Z" fill={hair} />
            </>
          )}
        </g>
        {layers.map((g, i) => {
          const shape = garmentShape(g);
          if (!shape) return null;
          return (
            <g key={g.id} className="avatar-layer" style={{ animationDelay: `${0.35 + i * 0.55}s` }}>
              {shape(`url(#${uid}-${i})`, shade(g.colorHex, -0.45))}
            </g>
          );
        })}
        {layers.map((g, i) => (
          <g key={`s-${g.id}`} className="avatar-sparkle" style={{ animationDelay: `${0.75 + i * 0.55}s` }}>
            <path d="M160 70 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="#ffd36b" />
            <path d="M36 170 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#ff8ab8" />
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Skin, hair and replay controls for the dress-up character. */
export function AvatarControls({ onReplay }: { onReplay: () => void }) {
  const [look, save] = useLook();
  return (
    <div className="avatar-controls">
        <div className="avatar-swatches" role="group" aria-label="Skin tone">
          {SKIN.map((c, i) => (
            <button key={c} type="button" className="avatar-swatch" style={{ background: c }} aria-label={`Skin tone ${i + 1}`} aria-pressed={look.skin === i} onClick={() => save({ skin: i })} />
          ))}
        </div>
        <div className="avatar-swatches" role="group" aria-label="Hair colour">
          {HAIR_COLOURS.map((c, i) => (
            <button key={c} type="button" className="avatar-swatch" style={{ background: c }} aria-label={`Hair colour ${i + 1}`} aria-pressed={look.hair === i} onClick={() => save({ hair: i })} />
          ))}
        </div>
        <div className="chips" role="group" aria-label="Hair style">
          {HAIR_STYLES.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={look.style === s} onClick={() => save({ style: s })}>
              {s}
            </button>
          ))}
          <button type="button" className="chip" onClick={onReplay}>
            ↻ Replay
          </button>
        </div>
    </div>
  );
}
