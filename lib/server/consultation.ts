// Vision observation for the colour consultation. Server-only.
// Unlike lib/server/ai.ts there is deliberately NO mock fallback: if the model
// can't look at the photo, the user is told so.

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { SKIN_DEPTHS, clampAxes, type Observation, type SkinDepth } from "@/lib/consultation/classify";
import { aiConfigured, aiModel } from "./ai";
import type { ParsedImage } from "./guard";

export const PhotoIssues = [
  "no-face", "multiple-faces", "face-obscured", "possible-minor", "not-a-photo", "beauty-filter",
  "heavy-makeup", "colour-cast", "poor-light", "low-resolution", "dyed-hair", "coloured-lenses",
] as const;
export type PhotoIssue = (typeof PhotoIssues)[number];

/** Any of these means no result at all, whatever the model's scores say. */
const BLOCKING: PhotoIssue[] = ["no-face", "multiple-faces", "face-obscured", "possible-minor", "not-a-photo"];

export const ObservationZ = z.object({
  usable: z.boolean().describe("False if the photo cannot support a responsible colour analysis"),
  issues: z.array(z.enum(PhotoIssues)),
  temperature: z.number().describe("-1 clearly cool undertone, 0 neutral, 1 clearly warm. Never derived from skin depth."),
  value: z.number().describe("-1 very deep overall colouring (hair, eyes, skin), 1 very light"),
  chroma: z.number().describe("-1 very soft/muted colouring, 1 very clear/bright"),
  contrast: z.number().describe("0 hair, skin and eyes are similar in depth; 1 strongly different"),
  skinDepth: z.enum(SKIN_DEPTHS as [SkinDepth, ...SkinDepth[]]),
  hair: z.string().describe("Natural hair colour, or 'not visible' / 'appears dyed: …'"),
  eyes: z.string().describe("Eye colour, or 'not clearly visible'"),
  reliability: z.number().describe("0 to 1: how well this photo supports the observations"),
  undertoneReason: z.string(),
  valueReason: z.string(),
  chromaReason: z.string(),
  contrastReason: z.string(),
});

const SYSTEM = `You are a personal colour consultant's observation step. The user is an adult who uploaded their own face photo and explicitly consented to colour analysis.
Report only colour observations needed for styling. Never identify the person, and never comment on ethnicity, age, weight, health, attractiveness or facial features.
Method:
1. Check suitability first: exactly one clearly visible face, natural-looking light, no beauty filter. If the person could plausibly be under 18, report "possible-minor".
2. Correct mentally for white balance using neutral references in the scene (whites of the eyes, walls, clothing). If there is no way to separate light from colouring, report "colour-cast" and lower reliability.
3. Judge undertone (temperature) from the hue bias of skin, hair and eyes, independently of how light or deep the skin is. Deep skin can be cool; light skin can be warm. When cues disagree, stay near 0.
4. Judge value, chroma and contrast separately. Use the full range only when the evidence is strong.
Each reason is one plain sentence addressed to "you" that cites what was visible. If unsure, say so and lower reliability.`;

export type ObserveResult =
  | { ok: true; observation: Observation }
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

/** Turn the raw model output into a result. Exported for tests. */
export function toResult(raw: z.infer<typeof ObservationZ>): ObserveResult {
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
    observation: {
      source: "ai",
      axes: clampAxes(raw),
      skinDepth: raw.skinDepth,
      hair: raw.hair.slice(0, 80),
      eyes: raw.eyes.slice(0, 80),
      reliability: Math.min(1, Math.max(0, raw.reliability)),
      reasoning: {
        undertone: raw.undertoneReason,
        value: raw.valueReason,
        chroma: raw.chromaReason,
        contrast: raw.contrastReason,
      },
      caveats: issues.map((i) => ISSUE_ADVICE[i]),
    },
  };
}

const unavailable = (message: string): ObserveResult => ({ ok: false, code: "UNAVAILABLE", message, issues: [] });

// Models that accept the server-side "default" refusal fallback.
const WITH_FALLBACK = /^claude-(opus-5|sonnet-5-[56]|fable-5-[12])/;

export async function observeColouring(image: ParsedImage, deviceNote: string): Promise<ObserveResult> {
  if (!aiConfigured()) return unavailable("AI analysis needs an Anthropic API key on the server (ANTHROPIC_API_KEY). Nothing has been analysed.");
  const model = aiModel();
  const format = zodOutputFormat(ObservationZ);
  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 55_000, maxRetries: 1 });
    const response = await client.beta.messages.create({
      model,
      max_tokens: 8000,
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: image.mediaType, data: image.base64 } },
            { type: "text", text: `Observe my colouring. ${deviceNote}` },
          ],
        },
      ],
      output_config: { effort: "medium", format: { type: format.type, schema: format.schema } },
      ...(WITH_FALLBACK.test(model) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    });
    if (response.stop_reason === "refusal") return unavailable("The AI declined to analyse this photo.");
    if (response.stop_reason !== "end_turn") return unavailable("The analysis didn't finish. Please try again.");
    const text = response.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const parsed = ObservationZ.safeParse(JSON.parse(text));
    return parsed.success ? toResult(parsed.data) : unavailable("The analysis came back incomplete. Please try again.");
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return unavailable("The AI service is busy. Please try again in a minute.");
    return unavailable("The AI service couldn't be reached. Please try again.");
  }
}
