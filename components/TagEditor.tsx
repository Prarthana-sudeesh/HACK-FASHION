"use client";

import { useId } from "react";
import { nameColour, normaliseHex } from "@/lib/colors";
import { AESTHETICS, CATEGORIES, OCCASIONS, PATTERNS, type Aesthetic, type GarmentTags, type Occasion, type Warmth } from "@/lib/types";

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

/** Editable auto-tags: every field the AI (or mock) filled in can be changed before saving. */
export function TagEditor({ tags, onChange }: { tags: GarmentTags; onChange: (t: GarmentTags) => void }) {
  const id = useId();
  const set = <K extends keyof GarmentTags>(k: K, v: GarmentTags[K]) => onChange({ ...tags, [k]: v });
  return (
    <div className="form-grid">
      <label htmlFor={`${id}-name`}>Name</label>
      <input id={`${id}-name`} value={tags.name} maxLength={60} onChange={(e) => set("name", e.target.value)} />

      <label htmlFor={`${id}-cat`}>Category</label>
      <select id={`${id}-cat`} value={tags.category} onChange={(e) => set("category", e.target.value as GarmentTags["category"])}>
        {CATEGORIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>

      <label htmlFor={`${id}-col`}>Colour</label>
      <div className="row">
        <input
          id={`${id}-col`}
          type="color"
          value={normaliseHex(tags.colorHex)}
          onChange={(e) => onChange({ ...tags, colorHex: e.target.value, colorName: nameColour(e.target.value) })}
        />
        <span>{tags.colorName}</span>
      </div>

      <label htmlFor={`${id}-pat`}>Pattern</label>
      <select id={`${id}-pat`} value={tags.pattern} onChange={(e) => set("pattern", e.target.value as GarmentTags["pattern"])}>
        {PATTERNS.map((p) => (
          <option key={p}>{p}</option>
        ))}
      </select>

      <label htmlFor={`${id}-warm`}>Warmth</label>
      <div className="row">
        <input
          id={`${id}-warm`}
          type="range"
          min={1}
          max={5}
          value={tags.warmth}
          onChange={(e) => set("warmth", Number(e.target.value) as Warmth)}
          aria-valuetext={`${tags.warmth} of 5`}
        />
        <span>{tags.warmth}/5</span>
      </div>

      <span className="form-label">Style</span>
      <div className="chips" role="group" aria-label="Style">
        {AESTHETICS.map((a) => (
          <button key={a} type="button" className="chip" aria-pressed={tags.styles.includes(a)} onClick={() => set("styles", toggle<Aesthetic>(tags.styles, a))}>
            {a}
          </button>
        ))}
      </div>

      <span className="form-label">Occasions</span>
      <div className="chips" role="group" aria-label="Occasions">
        {OCCASIONS.map((o) => (
          <button key={o} type="button" className="chip" aria-pressed={tags.occasions.includes(o)} onClick={() => set("occasions", toggle<Occasion>(tags.occasions, o))}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
