// Colour observation with Google Gemini. Server-only.
// There is deliberately no mock fallback: if Gemini can't analyse the photo,
// the user is told exactly why.

import { z } from "zod";
import { SKIN_DEPTHS, clampAxes, type Observation, type SkinDepth } from "@/lib/consultation/classify";
import { geminiJson, geminiKey, type GeminiOutcome } from "./gemini";
import type { ParsedImage } from "./guard";

export const PhotoIssues = [
  "no-face", "multiple-faces", "face-obscured", "possible-minor", "not-a-photo", "beauty-filter",
  "heavy-makeup", "colour-cast", "poor-light", "low-resolution", "dyed-hair", "coloured-lenses",
] as const;
export type PhotoIssue = (typeof PhotoIssues)[number];

/** Any of these means no result at all. */
const BLOCKING: PhotoIssue[] = ["no-face", "multiple-faces", "face-obscured", "possible-minor", "not-a-photo"];

const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const ObservationZ = z.object({
  usable: z.boolean(),
  issues: z.array(z.enum(PhotoIssues)),
  temperature: z.number(),
  value: z.number(),
  chroma: z.number(),
  contrast: z.number(),
  skinDepth: z.enum(SKIN_DEPTHS as [SkinDepth, ...SkinDepth[]]),
  hair: z.string(),
  eyes: z.string(),
  reliability: z.number(),
  undertoneReason: z.string(),
  valueReason: z.string(),
  chromaReason: z.string(),
  contrastReason: z.string(),
  signature: z.array(z.object({ name: z.string(), hex: Hex })).max(8),
});

// Gemini's structured-output schema, matching ObservationZ.
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    usable: { type: "BOOLEAN" },
    issues: { type: "ARRAY", items: { type: "STRING", enum: [...PhotoIssues] } },
    temperature: { type: "NUMBER" },
    value: { type: "NUMBER" },
    chroma: { type: "NUMBER" },
    contrast: { type: "NUMBER" },
    skinDepth: { type: "STRING", enum: [...SKIN_DEPTHS] },
    hair: { type: "STRING" },
    eyes: { type: "STRING" },
    reliability: { type: "NUMBER" },
    undertoneReason: { type: "STRING" },
    valueReason: { type: "STRING" },
    chromaReason: { type: "STRING" },
    contrastReason: { type: "STRING" },
    signature: {
      type: "ARRAY",
      items: { type: "OBJECT", properties: { name: { type: "STRING" }, hex: { type: "STRING" } }, required: ["name", "hex"] },
    },
  },
  required: [
    "usable", "issues", "temperature", "value", "chroma", "contrast", "skinDepth", "hair", "eyes", "reliability",
    "undertoneReason", "valueReason", "chromaReason", "contrastReason", "signature",
  ],
};

const SYSTEM = `You are the observation step of a personal colour consultation. The user is an adult who uploaded their own face photo and consented to colour analysis.
Describe colour only. Never identify the person, and never comment on ethnicity, age, weight, health, attractiveness or facial features.
Method:
1. Suitability: exactly one clearly visible face, natural-looking light, no beauty filter, not a drawing or screenshot. If the person could be under 18, add "possible-minor". Set usable=false when a responsible analysis is impossible.
2. Account for light: judge colour after allowing for the white balance of the scene (whites of the eyes, background, clothing). If light tint could be mistaken for skin colour, add "colour-cast" and lower reliability.
3. Undertone (temperature) comes from the hue bias of skin, hair and eyes, independent of skin depth. Deep skin can be cool; light skin can be warm. When cues disagree, stay near 0.
4. Judge value (overall lightness of hair, eyes and skin), chroma (clarity versus softness) and contrast (how different hair, skin and eyes are) separately.
5. signature: 5 to 6 colours sampled from what is visible (hair, brows, eyes, lips, cheeks), as natural hex codes with a short descriptive name. These are the person's own colours, not a fixed palette.
Each reason is one plain sentence addressed to "you" that cites what was visible. Be honest about uncertainty and lower reliability when the photo is limited.`;

export type ObserveResult =
  | { ok: true; observation: Observation; model: string }
  | { ok: false; code: "UNAVAILABLE" | "UNSUITABLE"; message: string; issues: PhotoIssue[] };

export const ISSUE_ADVICE: Record<PhotoIssue, string> = {
  "no-face": "We couldn't find a face. Use a front-facing portrait.",
  "multiple-faces": "Use a photo with only you in it.",
  "face-obscured": "Uncover your face: no sunglasses, mask or heavy shadow.",
  "possible-minor": "This service is for adults only, so we can't analyse this photo.",
  "not-a-photo": "Use a real photograph, not a drawing or screenshot.",
  "beauty-filter": "Turn off beauty and colour filters.",
  "heavy-makeup": "Remove heavy make-up so your natural colouring shows.",
  "colour-cast": "The light is tinted. Face a window in daytime, away from warm bulbs.",
  "poor-light": "Find soft, even daylight.",
  "low-resolution": "Use a sharper, larger photo.",
  "dyed-hair": "Your hair looks dyed, so it counted for less.",
  "coloured-lenses": "Coloured lenses can mislead: remove them if you can.",
};

/** Turn the model's output into a result. Exported for tests. */
export function toResult(raw: z.infer<typeof ObservationZ>, model = "gemini"): ObserveResult {
  const issues = [...new Set(raw.issues)];
  const blocking = issues.filter((i) => BLOCKING.includes(i));
  if (!raw.usable || blocking.length) {
    const shown = blocking.length ? blocking : issues;
    return {
      ok: false,
      code: "UNSUITABLE",
      issues: shown,
      message: shown.length ? shown.map((i) => ISSUE_ADVICE[i]).join(" ") : "This photo can't support a reliable analysis. Try natural daylight.",
    };
  }
  return {
    ok: true,
    model,
    observation: {
      source: "ai",
      axes: clampAxes(raw),
      skinDepth: raw.skinDepth,
      hair: raw.hair.slice(0, 80),
      eyes: raw.eyes.slice(0, 80),
      reliability: Math.min(1, Math.max(0, raw.reliability)),
      reasoning: { undertone: raw.undertoneReason, value: raw.valueReason, chroma: raw.chromaReason, contrast: raw.contrastReason },
      caveats: issues.map((i) => ISSUE_ADVICE[i]),
      signature: raw.signature.slice(0, 6).map((c) => ({ name: c.name.slice(0, 40), hex: c.hex.toLowerCase() })),
    },
  };
}

const MESSAGES: Record<string, string> = {
  "no-key": "AI analysis needs a Google Gemini API key on the server (GEMINI_API_KEY). Nothing has been analysed.",
  rejected: "Google rejected the Gemini API key (it is invalid or expired). Nothing has been analysed.",
  restricted: "The Gemini key is restricted, or the Generative Language API isn't enabled for its project. Nothing has been analysed.",
  quota: "The Gemini quota for this key has been reached. Try again later, or check the billing and limits in Google AI Studio.",
  busy: "Gemini is busy right now. Please try again in a minute.",
  blocked: "Gemini declined to analyse this photo.",
  network: "Gemini couldn't be reached. Please try again.",
  "bad-output": "The analysis came back incomplete. Please try again.",
  error: "The AI analysis couldn't be completed. Nothing has been analysed.",
};

export async function observeColouring(image: ParsedImage, deviceNote: string): Promise<ObserveResult> {
  if (!geminiKey()) return { ok: false, code: "UNAVAILABLE", message: MESSAGES["no-key"], issues: [] };
  const r: GeminiOutcome<z.infer<typeof ObservationZ>> = await geminiJson({
    system: SYSTEM,
    parts: [
      { inline_data: { mime_type: image.mediaType, data: image.base64 } },
      { text: `Observe this person's colouring for a colour consultation. ${deviceNote}` },
    ],
    responseSchema: RESPONSE_SCHEMA,
    parse: (raw) => ObservationZ.parse(raw),
    fast: true,
  });
  if (!r.ok) {
    console.warn(`[consultation] Gemini ${r.reason}: ${r.detail}`);
    return { ok: false, code: "UNAVAILABLE", message: MESSAGES[r.reason] ?? MESSAGES.error, issues: [] };
  }
  return toResult(r.data, r.model);
}
