"use client";

// Twelve pieces, many outfits: what you own, and what is worth finding.

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/components/Store";
import { capsuleFor, outfitCount, ownedMatch } from "@/lib/consultation/check";
import type { Season } from "@/lib/consultation/seasons";

const KEY = "fitcheck-capsule";

export function Capsule({ season }: { season: Season }) {
  const { closet } = useStore();
  const [ticked, setTicked] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const pieces = capsuleFor(season);

  useEffect(() => {
    try {
      const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(v)) setTicked(v.filter((x): x is string => typeof x === "string"));
    } catch {
      /* start empty */
    }
  }, []);

  function toggle(id: string) {
    setTicked((t) => {
      const next = t.includes(id) ? t.filter((x) => x !== id) : [...t, id];
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* private browsing: not remembered */
      }
      return next;
    });
  }

  const rows = pieces.map((p) => {
    const match = ownedMatch(p, closet);
    return { p, match, have: Boolean(match) || ticked.includes(p.id) };
  });
  const owned = rows.filter((r) => r.have);
  const missing = rows.filter((r) => !r.have);

  return (
    <div>
      <p>Twelve pieces in your colours. Buy less, and wear more of what you have.</p>
      <div className="pc-progress" role="meter" aria-label="Capsule completed" aria-valuemin={0} aria-valuemax={12} aria-valuenow={owned.length}>
        <i style={{ width: `${(owned.length / pieces.length) * 100}%` }} />
      </div>
      <p className="pc-lead" aria-live="polite">
        {owned.length} of 12 pieces · {outfitCount(owned.map((r) => r.p))} outfits now · {outfitCount(pieces)} when complete
      </p>
      <ul className="pc-capsule">
        {rows.map(({ p, match, have }, i) => (
          <li key={p.id} className={have ? "have" : ""} style={{ ["--d" as string]: `${i * 60}ms` }}>
            <span className="pc-capsule-swatch" style={{ background: p.shade.hex }} />
            <strong>{p.name}</strong>
            <span className="pc-fine">{p.shade.name}</span>
            {match ? (
              <span className="pc-fine">✓ In your closet: {match.name}</span>
            ) : (
              <>
                <label><input type="checkbox" checked={have} onChange={() => toggle(p.id)} /> I own this</label>
                {!have && (
                  <Link href={`/thrift?q=${encodeURIComponent(`${p.shade.name} ${p.name.toLowerCase()}`)}&category=${p.category}&color=${encodeURIComponent(p.shade.hex)}`}>Find second-hand</Link>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
      {missing.length > 0 && (
        <button
          type="button"
          className="pc-btn pc-btn-quiet"
          onClick={() => void navigator.clipboard?.writeText(missing.map((r) => `${r.p.shade.name} ${r.p.name.toLowerCase()} (${r.p.shade.hex})`).join("\n")).then(() => setCopied(true))}
        >
          {copied ? "Shopping list copied" : "Copy my shopping list"}
        </button>
      )}
    </div>
  );
}
