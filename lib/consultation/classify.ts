// Turns colour *observations* (from the AI or a self-assessment) into a season.
// Deterministic on purpose: the model describes, this code decides.

import { SEASONS, type Axes, type Season } from "./seasons";

export type SkinDepth = "very light" | "light" | "medium" | "tan" | "deep" | "very deep";
export const SKIN_DEPTHS: SkinDepth[] = ["very light", "light", "medium", "tan", "deep", "very deep"];

export interface Observation {
  source: "ai";
  axes: Axes;
  skinDepth: SkinDepth;
  hair: string;
  eyes: string;
  /** 0..1: how trustworthy the observations are. */
  reliability: number;
  reasoning: { undertone: string; value: string; chroma: string; contrast: string };
  /** Things that may have affected the result. */
  caveats: string[];
  /** The person's own colours sampled from the photo (personalised, not from a fixed palette). */
  signature?: { name: string; hex: string }[];
}

export interface Ranked {
  season: Season;
  distance: number;
}

export interface Consultation {
  observation: Observation;
  season: Season;
  runnerUp: Season;
  confidence: number;
  /** False when the evidence is too weak to name one season. */
  conclusive: boolean;
  undertone: "warm" | "cool" | "neutral";
}

export const MIN_CONFIDENCE = 0.35;
const WEIGHTS: Axes = { temperature: 1.2, value: 1, chroma: 1, contrast: 0.8 };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : 0));

export function clampAxes(a: Axes): Axes {
  return {
    temperature: clamp(a.temperature, -1, 1),
    value: clamp(a.value, -1, 1),
    chroma: clamp(a.chroma, -1, 1),
    contrast: clamp(a.contrast, 0, 1),
  };
}

export function rankSeasons(axes: Axes): Ranked[] {
  const keys = Object.keys(WEIGHTS) as (keyof Axes)[];
  return SEASONS.map((season) => ({
    season,
    distance: Math.sqrt(keys.reduce((sum, k) => sum + WEIGHTS[k] * (axes[k] - season.axes[k]) ** 2, 0)),
  })).sort((a, b) => a.distance - b.distance);
}

export const undertoneOf = (temperature: number): Consultation["undertone"] =>
  temperature > 0.2 ? "warm" : temperature < -0.2 ? "cool" : "neutral";

export function classify(observation: Observation): Consultation {
  const axes = clampAxes(observation.axes);
  const [first, second] = rankSeasons(axes);
  // A clear winner scores higher than a near tie; weak evidence caps everything.
  const margin = second.distance > 0 ? (second.distance - first.distance) / second.distance : 0;
  // Colouring far from every season (or with no signal at all) is less certain.
  const fit = clamp(1.25 - first.distance / 2, 0.4, 1);
  const confidence = clamp(observation.reliability, 0, 1) * fit * (0.6 + Math.min(0.4, margin * 1.6));
  return {
    observation: { ...observation, axes },
    season: first.season,
    runnerUp: second.season,
    confidence: Math.round(confidence * 100) / 100,
    conclusive: confidence >= MIN_CONFIDENCE,
    undertone: undertoneOf(axes.temperature),
  };
}
