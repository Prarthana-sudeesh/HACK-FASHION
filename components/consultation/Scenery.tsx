"use client";

// Our own storybook landscape: watercolour hills, gold line-work, a swatch
// balloon and an alpaca caravan carrying fabrics. Layers drift with the pointer.
// Decorative only.

import { useEffect, useRef } from "react";
import "./scenery.css";

const GOLD = "#b9944f";
const INK = "#6d5b47";

function Layer({ depth, className = "", children }: { depth: number; className?: string; children: React.ReactNode }) {
  return (
    <svg className={`pc-layer ${className}`} style={{ ["--depth" as string]: depth }} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
      {children}
    </svg>
  );
}

/** Soft, ragged edges like wet paint. Applied to still shapes only. */
function Wash({ id }: { id: string }) {
  return (
    <filter id={id} x="-10%" y="-20%" width="120%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="3" seed="4" result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="42" />
      <feGaussianBlur stdDeviation="1.6" />
    </filter>
  );
}

function Star({ x, y, r, d }: { x: number; y: number; r: number; d: number }) {
  const k = r * 0.7;
  return (
    <g className="pc-glint" style={{ animationDelay: `${d}s`, transformOrigin: `${x}px ${y}px` }} stroke={GOLD} strokeWidth="2.4" strokeLinecap="round">
      <path d={`M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}M${x - k / 1.4} ${y - k / 1.4}l${k * 1.4} ${k * 1.4}M${x + k / 1.4} ${y - k / 1.4}l${-k * 1.4} ${k * 1.4}`} />
    </g>
  );
}

function Tree({ x, y, h, o = 1 }: { x: number; y: number; h: number; o?: number }) {
  const w = h * 0.36;
  const tier = (f: number, s: number) => `M${x} ${y - h * f}C${x + w * s * 0.25} ${y - h * (f - 0.14)} ${x + w * s * 0.7} ${y - h * (f - 0.24)} ${x + w * s} ${y - h * (f - 0.3)}Q${x} ${y - h * (f - 0.24)} ${x - w * s} ${y - h * (f - 0.3)}C${x - w * s * 0.7} ${y - h * (f - 0.24)} ${x - w * s * 0.25} ${y - h * (f - 0.14)} ${x} ${y - h * f}Z`;
  return (
    <g opacity={o}>
      <g fill="#a8946f" opacity="0.5" filter="url(#pc-wash-tree)">
        {[[1, 0.55], [0.82, 0.75], [0.62, 0.95], [0.44, 1.12]].map(([f, s]) => (
          <path key={f} d={tier(f, s)} />
        ))}
      </g>
      <path d={`M${x} ${y - h * 0.92}V${y}M${x - w * 0.55} ${y - h * 0.45}q${w * 0.55} ${h * 0.07} ${w * 1.1} ${-h * 0.02}M${x - w * 0.8} ${y - h * 0.22}q${w * 0.8} ${h * 0.08} ${w * 1.6} 0`} fill="none" stroke={GOLD} strokeWidth="1.6" opacity="0.7" />
      {[[-0.4, 0.3], [0.5, 0.42], [-0.15, 0.55], [0.2, 0.7], [0.65, 0.16]].map(([dx, f], i) => (
        <circle key={i} className="pc-lamp" style={{ animationDelay: `${i * 0.7}s` }} cx={x + w * dx} cy={y - h * f} r={h * 0.022} fill="#f6d78a" />
      ))}
    </g>
  );
}

/** A small walking alpaca wearing a fabric blanket. */
function Walker({ x, cloth, d }: { x: number; cloth: string; d: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <g className="pc-walk" style={{ animationDelay: `${d}s` }} fill="#fbf6ec" stroke={INK} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        <path d="M14 66v30M30 68v28M70 68v28M86 66v30" fill="none" />
        <path d="M8 46c0-16 14-22 30-20 8-6 24-6 32 0 16-2 26 6 24 20 4 14-10 26-26 24-16 6-34 6-44 0C12 70 6 60 8 46Z" />
        <path d="M76 36c2-14 4-28 8-36l-2-14 8 10h6l8-10-2 16c10 4 10 16 0 18-6 2-8 0-8 6 0 10-2 18-4 22Z" />
        <circle cx="93" cy="7" r="1.8" fill={INK} />
        <path d="M30 27c10-6 30-6 40 0l4 30c-14 8-34 8-48 0Z" fill={cloth} />
        <path d="M31 36c12-4 26-4 40 0M29 49c14-4 30-4 44 0" fill="none" stroke="#fbf6ec" />
      </g>
    </g>
  );
}

export function Scenery({ variant }: { variant: "cover" | "quiet" }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        ref.current?.style.setProperty("--mx", String(e.clientX / window.innerWidth - 0.5));
        ref.current?.style.setProperty("--my", String(e.clientY / window.innerHeight - 0.5));
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  const cover = variant === "cover";
  return (
    <div ref={ref} className={`pc-scenery pc-scenery-${variant}`} aria-hidden="true">
      <Layer depth={6}>
        <Star x={150} y={130} r={42} d={0} />
        <Star x={1420} y={200} r={52} d={1.3} />
        <Star x={1180} y={90} r={28} d={2.2} />
        <Star x={430} y={90} r={14} d={0.8} />
        <Star x={1010} y={300} r={10} d={1.8} />
        <Star x={300} y={330} r={12} d={2.9} />
        <g className="pc-moon">
          <circle cx="220" cy="300" r="86" fill="#efdcb6" opacity="0.6" />
          <circle cx="226" cy="296" r="88" fill="none" stroke={GOLD} strokeWidth="2" strokeDasharray="300 40 140 60" />
        </g>
      </Layer>

      <Layer depth={10}>
        <Wash id="pc-wash" />
        <g transform="translate(0 110)">
        <g filter="url(#pc-wash)">
          <path d="M-60 640C160 560 260 400 420 440s230 140 420 70 250-190 420-120 250 110 420 70v460H-60Z" fill="#d9cbb0" opacity="0.38" />
        </g>
        <path d="M180 520c80-46 150-108 240-80 34 12 62 34 96 46M930 455c80-50 150-130 250-100 40 14 74 42 120 58" fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
        </g>
      </Layer>

      {cover && (
        <Layer depth={18} className="pc-balloon-layer">
          <g className="pc-balloon">
            <g transform="translate(1340 450)">
              <path d="M0-120c62 0 96 44 96 90 0 50-46 86-72 112h-48C-50 56-96 20-96-30c0-46 34-90 96-90Z" fill="#f4e9d3" />
              {[["#c98b7a", -62], ["#d9b56c", -24], ["#9aa989", 14], ["#8fa3b8", 52]].map(([c, x]) => (
                <path key={c} d={`M${x} -106c-22 40-26 100 ${-Number(x) * 0.35} 188h14c${Number(x) * 0.1}-74 4-138 -8-190Z`} fill={String(c)} opacity="0.75" />
              ))}
              <path d="M0-120c62 0 96 44 96 90 0 50-46 86-72 112h-48C-50 56-96 20-96-30c0-46 34-90 96-90ZM-24 82l8 34M24 82l-8 34M0 82v34" fill="none" stroke={GOLD} strokeWidth="2.4" />
              <rect x="-20" y="116" width="40" height="28" rx="4" fill="#cdb287" stroke={INK} strokeWidth="2" />
            </g>
          </g>
        </Layer>
      )}

      <Layer depth={16}>
        <g filter="url(#pc-wash)">
          <path d="M-60 720C200 640 420 700 640 660s340-60 560 0 300 0 460-30v330H-60Z" fill="#e3d5ba" opacity="0.55" />
        </g>
        {/* the atelier on the hill */}
        {cover && (
          <g transform="translate(330 640)" stroke={GOLD} strokeWidth="2" fill="#f6eddc" strokeLinejoin="round">
            <path d="M0 90V36l38-30 38 30v54ZM76 90V50h70v40ZM76 50l12-18h46l12 18ZM146 90V22l22-38 22 38v68Z" />
            <path d="M28 90V62a10 10 0 0 1 20 0v28M94 62h12v12H94ZM120 62h12v12h-12ZM162 34h12v18h-12Z" fill="#f1d692" />
          </g>
        )}
        <path d="M-40 742c240-50 430 10 660-14s420-60 640-6 260-6 380-24" fill="none" stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
      </Layer>

      {cover && (
        <Layer depth={22}>
          <g className="pc-caravan">
            <g transform="translate(0 786)">
              <path d="M96 40Q150 70 200 40M296 40q52 30 104 0" fill="none" stroke={GOLD} strokeWidth="2" />
              <Walker x={0} cloth="#c98b7a" d={0} />
              <Walker x={200} cloth="#9aa989" d={0.35} />
              <Walker x={400} cloth="#d9b56c" d={0.7} />
            </g>
          </g>
        </Layer>
      )}

      <Layer depth={32}>
        <Wash id="pc-wash-tree" />
        <Tree x={90} y={900} h={430} />
        <Tree x={230} y={920} h={290} o={0.8} />
        {cover && <Tree x={400} y={940} h={220} o={0.55} />}
        {cover && <Tree x={1180} y={930} h={240} o={0.6} />}
        {cover && (
          <g className="pc-narrow">
            <Tree x={520} y={930} h={240} o={0.8} />
            <Tree x={1080} y={930} h={280} o={0.8} />
          </g>
        )}
        <Tree x={1370} y={920} h={340} o={0.85} />
        <Tree x={1520} y={900} h={460} />
      </Layer>
    </div>
  );
}
