// The no-AI route: the questions a consultant would ask in the chair.
// Answers become the same observation shape the AI produces.

import type { Observation, SkinDepth } from "./classify";
import type { Axes } from "./seasons";

export interface Question {
  id: string;
  axis: keyof Axes | "depth";
  prompt: string;
  help?: string;
  options: { label: string; score: number; skin?: SkinDepth }[];
}

export const QUESTIONS: Question[] = [
  {
    id: "veins", axis: "temperature", prompt: "In daylight, the veins inside your wrist look mostly…",
    options: [{ label: "Greenish or olive", score: 0.8 }, { label: "Blue or purple", score: -0.8 }, { label: "A mix of both", score: 0 }],
  },
  {
    id: "white", axis: "temperature", prompt: "Against your bare face, which looks healthier?",
    help: "Hold each near your chin by a window.",
    options: [{ label: "Cream or ivory", score: 1 }, { label: "Bright white", score: -1 }, { label: "No real difference", score: 0 }],
  },
  {
    id: "metal", axis: "temperature", prompt: "Which jewellery makes your skin glow?",
    options: [{ label: "Yellow gold", score: 0.9 }, { label: "Silver", score: -0.9 }, { label: "Both equally", score: 0 }],
  },
  {
    id: "lip", axis: "temperature", prompt: "Which lip shade suits you better?",
    options: [{ label: "Coral or peach", score: 0.9 }, { label: "Berry or blue-pink", score: -0.9 }, { label: "Both are fine", score: 0 }],
  },
  {
    id: "skin", axis: "depth", prompt: "How deep is your skin, untanned?",
    help: "Depth is not undertone: any depth can be warm, cool or neutral.",
    options: [
      { label: "Very light", score: 0.9, skin: "very light" }, { label: "Light", score: 0.5, skin: "light" }, { label: "Medium", score: 0, skin: "medium" },
      { label: "Tan", score: -0.3, skin: "tan" }, { label: "Deep", score: -0.7, skin: "deep" }, { label: "Very deep", score: -0.9, skin: "very deep" },
    ],
  },
  {
    id: "hair", axis: "value", prompt: "Your natural hair colour is…",
    options: [{ label: "Blonde or very light", score: 1 }, { label: "Light to medium brown", score: 0.3 }, { label: "Dark brown", score: -0.6 }, { label: "Black or near black", score: -1 }],
  },
  {
    id: "eyes", axis: "value", prompt: "Your eyes are…",
    options: [{ label: "Light", score: 0.7 }, { label: "Medium", score: 0 }, { label: "Deep and dark", score: -0.8 }],
  },
  {
    id: "clarity", axis: "chroma", prompt: "Look at your eyes in a mirror. They appear…",
    options: [{ label: "Bright and sparkling", score: 0.9 }, { label: "Soft and blended", score: -0.9 }, { label: "Somewhere between", score: 0 }],
  },
  {
    id: "bright", axis: "chroma", prompt: "When you wear a really vivid colour…",
    options: [{ label: "I come alive", score: 1 }, { label: "The colour wears me", score: -1 }, { label: "It depends", score: 0 }],
  },
  {
    id: "contrast", axis: "contrast", prompt: "The difference between your hair, skin and eyes is…",
    options: [{ label: "Subtle", score: 0.2 }, { label: "Moderate", score: 0.5 }, { label: "Striking", score: 0.9 }],
  },
];

/** Answers are option indexes; a missing answer means "not sure". */
export function observeFromAnswers(answers: Record<string, number>): Observation | null {
  const picked = QUESTIONS.flatMap((q) => {
    const option = q.options[answers[q.id]];
    return option ? [{ q, option }] : [];
  });
  if (picked.length < 7) return null;
  const mean = (axis: Question["axis"], fallback = 0) => {
    const xs = picked.filter((p) => p.q.axis === axis).map((p) => p.option.score);
    return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : fallback;
  };
  const depth = picked.find((p) => p.q.id === "skin")?.option;
  const said = (id: string) => picked.find((p) => p.q.id === id)?.option.label.toLowerCase() ?? "not answered";
  const temps = picked.filter((p) => p.q.axis === "temperature").map((p) => p.option.score);
  const conflicting = temps.some((t) => t > 0) && temps.some((t) => t < 0);
  // Value blends hair and eyes with skin depth; undertone never uses depth.
  const value = depth ? mean("value") * 0.7 + depth.score * 0.3 : mean("value");
  return {
    source: "self",
    axes: { temperature: mean("temperature"), value, chroma: mean("chroma"), contrast: mean("contrast", 0.5) },
    skinDepth: depth?.skin ?? "medium",
    hair: said("hair"),
    eyes: said("eyes"),
    // Self-report is useful but never as strong as draping in person.
    reliability: (picked.length / QUESTIONS.length) * (conflicting ? 0.55 : 0.7),
    reasoning: {
      undertone: conflicting
        ? "Your undertone answers point both ways, which often indicates a neutral undertone."
        : "Based on your wrist veins, white against cream, metals and lip shades. Skin depth was not used.",
      value: `Your hair (${said("hair")}), eyes (${said("eyes")}) and skin depth set how light or deep your colouring is.`,
      chroma: "Based on how clear your eyes look and how you carry vivid colour.",
      contrast: `You described the contrast between hair, skin and eyes as ${said("contrast")}.`,
    },
    caveats: ["This result comes from your own answers, not from AI image analysis."],
  };
}
