// Vision and text analysis. Server-only. Uses the Anthropic API when
// ANTHROPIC_API_KEY is set, otherwise Gemini when GEMINI_API_KEY is set.
// Every function returns structured JSON validated with zod, and falls back to
// a deterministic mock when there is no key or the call fails.

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { nameColour, normaliseHex } from "@/lib/colors";
import {
  type ColourAnalysis,
  type Translation,
  type TrendExplanation,
  mockBreakdown,
  mockColourAnalysis,
  mockCompleteLook,
  mockTags,
  mockTranslate,
  mockTrendExplanation,
} from "@/lib/mocks";
import type { Addition, CompletionResult } from "@/lib/sourcing";
import { AESTHETICS, CATEGORIES, OCCASIONS, PATTERNS } from "@/lib/types";
import type { Aesthetic, FitProfile, Garment, GarmentTags, InspirationBreakdown, InspirationPiece, Trend, Warmth } from "@/lib/types";
import { geminiJson, geminiKey } from "./gemini";
import type { ParsedImage } from "./guard";

export const DEFAULT_MODEL = "claude-opus-5-5";

const anthropicConfigured = () => Boolean(process.env.ANTHROPIC_API_KEY);

export function aiConfigured(): boolean {
  return anthropicConfigured() || geminiKey() !== null;
}

export function aiModel(): string {
  return anthropicConfigured() ? process.env.ANTHROPIC_MODEL || DEFAULT_MODEL : "gemini";
}

/** Turn a zod schema into the OpenAPI-style schema Gemini's structured output takes. */
export function geminiSchema(schema: z.ZodType): Record<string, unknown> {
  const conv = (node: Record<string, unknown>): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    if (typeof node.type === "string") out.type = node.type.toUpperCase();
    if (node.description) out.description = node.description;
    if (Array.isArray(node.enum)) out.enum = node.enum;
    if (node.items && typeof node.items === "object") out.items = conv(node.items as Record<string, unknown>);
    if (node.properties && typeof node.properties === "object") {
      out.properties = Object.fromEntries(Object.entries(node.properties as Record<string, Record<string, unknown>>).map(([k, v]) => [k, conv(v)]));
    }
    if (Array.isArray(node.required)) out.required = node.required;
    return out;
  };
  return conv(z.toJSONSchema(schema) as Record<string, unknown>);
}

let client: Anthropic | null = null;
function getClient(): Anthropic | null {
  if (!anthropicConfigured()) return null;
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 60_000, maxRetries: 2 });
  return client;
}

const SAFETY =
  "You are a fashion stylist assistant. Describe clothing only. Never identify a person, and never comment on anyone's face, body, weight, age, ethnicity or attractiveness. " +
  "If the image contains no clothing, return your best empty or generic answer.";

type Effort = "low" | "medium" | "high";

/** One structured call. Returns null on any failure so callers can fall back to a mock. */
async function structured<S extends z.ZodType>(opts: {
  schema: S;
  system: string;
  text: string;
  image?: ParsedImage;
  effort: Effort;
  maxTokens?: number;
}): Promise<{ data: z.infer<S> } | { failed: string }> {
  const anthropic = getClient();
  if (!anthropic) {
    if (!geminiKey()) return { failed: "no-key" };
    const r = await geminiJson({
      system: `${SAFETY}\n\n${opts.system}`,
      parts: [...(opts.image ? [{ inline_data: { mime_type: opts.image.mediaType, data: opts.image.base64 } }] : []), { text: opts.text }],
      responseSchema: geminiSchema(opts.schema),
      parse: (raw) => opts.schema.parse(raw) as z.infer<S>,
      maxOutputTokens: opts.maxTokens ?? 4000,
      fast: opts.effort === "low",
    });
    return r.ok ? { data: r.data } : { failed: `gemini-${r.reason}` };
  }
  const content: Anthropic.ContentBlockParam[] = [];
  if (opts.image) content.push({ type: "image", source: { type: "base64", media_type: opts.image.mediaType, data: opts.image.base64 } });
  content.push({ type: "text", text: opts.text });
  try {
    const response = await anthropic.messages.parse({
      model: aiModel(),
      max_tokens: opts.maxTokens ?? 8000,
      system: `${SAFETY}\n\n${opts.system}`,
      messages: [{ role: "user", content }],
      output_config: { effort: opts.effort, format: zodOutputFormat(opts.schema) },
    });
    if (response.stop_reason === "refusal") return { failed: "refusal" };
    if (!response.parsed_output) return { failed: "unparsed" };
    return { data: response.parsed_output as z.infer<S> };
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return { failed: "rate-limited" };
    if (err instanceof Anthropic.AuthenticationError) return { failed: "bad-key" };
    if (err instanceof Anthropic.APIError) return { failed: `api-${err.status ?? "error"}` };
    return { failed: "error" };
  }
}

export interface AiResult<T> {
  result: T;
  source: "ai" | "mock";
  /** Why a mock was used, when it was. */
  fallback?: string;
}

const fallbackNote = (why: string) =>
  why === "no-key" ? "AI key not set: showing a mock result." : `AI unavailable (${why}): showing a mock result.`;

// ---------- Schemas ----------

const CategoryZ = z.enum(CATEGORIES);
const PatternZ = z.enum(PATTERNS);
const AestheticZ = z.enum(AESTHETICS);
const OccasionZ = z.enum(OCCASIONS);

const TagsZ = z.object({
  name: z.string().describe("Short garment name, e.g. 'Cream cable-knit jumper'"),
  category: CategoryZ,
  colorHex: z.string().describe("Main colour of the garment as #rrggbb (ignore the background)"),
  pattern: PatternZ,
  styles: z.array(AestheticZ).describe("1 to 3 aesthetics"),
  occasions: z.array(OccasionZ).describe("1 to 4 occasions it suits"),
  warmth: z.number().describe("1 (very light) to 5 (very warm)"),
});

const PieceZ = z.object({
  category: CategoryZ,
  description: z.string().describe("Short shopping-style description, e.g. 'camel wool longline coat'"),
  colorHex: z.string().describe("#rrggbb"),
  pattern: PatternZ,
  silhouette: z.string().describe("Fit and shape, e.g. 'oversized, longline'"),
  styles: z.array(AestheticZ),
});

const BreakdownZ = z.object({
  aesthetic: AestheticZ,
  aestheticNotes: z.string().describe("One or two sentences on what makes the look work"),
  pieces: z.array(PieceZ).describe("Each visible garment, excluding accessories"),
  accessories: z.array(z.string()),
  palette: z.array(z.string()).describe("2 to 5 main colours as #rrggbb"),
});

const ColourZ = z.object({
  undertone: z.enum(["warm", "cool", "neutral"]),
  depth: z.enum(["light", "medium", "deep"]),
  contrast: z.enum(["low", "medium", "high"]),
  paletteId: z.enum(["spring", "summer", "autumn", "winter"]),
  confidence: z.number().describe("0 to 1; lower it for poor lighting, filters or heavy make-up"),
  lighting: z.enum(["ok", "too-dark", "too-bright", "colour-cast"]),
  notes: z.string().describe("One or two sentences, framed as a suggestion"),
});

const TranslationZ = z.object({
  summary: z.string(),
  keep: z.array(z.string()).describe("2 to 3 elements of the core appeal that were kept"),
  pieces: z.array(PieceZ),
});

const TrendZ = z.object({
  summary: z.string(),
  howToWear: z.array(z.string()).describe("2 to 4 short tips that use the user's owned pieces when possible"),
  caution: z.string().describe("One sentence on longevity, framed as an editorial estimate"),
});

const AdditionZ = PieceZ.extend({
  why: z.string().describe("One sentence on why this piece lifts the outfit (colour, proportion or texture)"),
});

const CompleteZ = z.object({
  direction: z.string().describe("One or two sentences on the direction the additions take the outfit"),
  additions: z.array(AdditionZ).describe("3 to 4 pieces to add, each a different role; never repeat a piece the outfit already has"),
});

// ---------- Normalisers ----------

const clampWarmth = (n: number): Warmth => Math.min(5, Math.max(1, Math.round(n))) as Warmth;
const uniq = <T>(xs: T[]) => [...new Set(xs)];

function normPiece(p: z.infer<typeof PieceZ>): InspirationPiece {
  const hex = normaliseHex(p.colorHex);
  return { ...p, colorHex: hex, colorName: nameColour(hex), styles: uniq(p.styles).slice(0, 3) };
}

// ---------- Public API ----------

export async function tagGarment(image: ParsedImage, fallbackHex: string, hint: string): Promise<AiResult<GarmentTags>> {
  const r = await structured({
    schema: TagsZ,
    system: "Tag a single garment from a product or flat-lay photo for a digital closet.",
    text: `Tag this garment.${hint ? ` The file is called "${hint}".` : ""}`,
    image,
    effort: "low",
  });
  if ("failed" in r) return { result: mockTags(fallbackHex, hint), source: "mock", fallback: fallbackNote(r.failed) };
  const hex = normaliseHex(r.data.colorHex);
  return {
    source: "ai",
    result: {
      name: r.data.name.slice(0, 60),
      category: r.data.category,
      colorHex: hex,
      colorName: nameColour(hex),
      pattern: r.data.pattern,
      styles: uniq(r.data.styles).slice(0, 3),
      occasions: uniq(r.data.occasions).slice(0, 4),
      warmth: clampWarmth(r.data.warmth),
    },
  };
}

export async function breakdownInspiration(image: ParsedImage, fallbackColours: string[]): Promise<AiResult<InspirationBreakdown>> {
  const r = await structured({
    schema: BreakdownZ,
    system:
      "Break down the outfit in a fashion inspiration image so the user can recreate it. List garments (with colour, pattern, silhouette), accessories, the overall aesthetic and the colour palette. Describe the clothes only, never the person.",
    text: "Break down this outfit.",
    image,
    effort: "medium",
  });
  if ("failed" in r) return { result: mockBreakdown(fallbackColours), source: "mock", fallback: fallbackNote(r.failed) };
  return {
    source: "ai",
    result: {
      aesthetic: r.data.aesthetic,
      aestheticNotes: r.data.aestheticNotes,
      pieces: r.data.pieces.slice(0, 6).map(normPiece),
      accessories: r.data.accessories.slice(0, 5),
      palette: r.data.palette.slice(0, 5).map((h) => ({ hex: normaliseHex(h), name: nameColour(h) })),
      source: "ai",
    },
  };
}

export async function analyseColour(image: ParsedImage, avgHex: string, brightness: number, lighting: ColourAnalysis["lighting"]): Promise<AiResult<ColourAnalysis>> {
  const r = await structured({
    schema: ColourZ,
    system:
      "Suggest a seasonal colour palette (spring, summer, autumn or winter) from a photo of the user, who is an adult and agreed to this. Judge undertone, depth and contrast from visible skin, hair and eyes. " +
      "Check the lighting first. This is a styling suggestion, not a fact: say so, and lower confidence for poor light, filters or make-up.",
    text: `Suggest a palette. On-device lighting check: ${lighting} (brightness ${Math.round(brightness)}/255).`,
    image,
    effort: "medium",
  });
  if ("failed" in r) return { result: mockColourAnalysis(avgHex, brightness, lighting), source: "mock", fallback: fallbackNote(r.failed) };
  return { source: "ai", result: { ...r.data, confidence: Math.min(1, Math.max(0, r.data.confidence)), source: "ai" } };
}

export async function translateAesthetic(pieces: InspirationPiece[], target: Aesthetic, paletteColours: string[], personal: Aesthetic[]): Promise<AiResult<Translation>> {
  const r = await structured({
    schema: TranslationZ,
    system:
      "Re-express an outfit in another aesthetic while keeping its core appeal (proportions, mood, colour story where it fits). Return one replacement piece per original piece, same category order.",
    text: JSON.stringify({
      outfit: pieces.map((p) => ({ category: p.category, description: p.description, colour: p.colorName, pattern: p.pattern })),
      targetAesthetic: target,
      userPalette: paletteColours.map((h) => nameColour(h)),
      userStyles: personal,
      instruction: paletteColours.length ? "Use colours from userPalette where possible (Make It Mine)." : "Use colours typical for the target aesthetic.",
    }),
    effort: "medium",
  });
  if ("failed" in r) return { result: mockTranslate(pieces, target, paletteColours), source: "mock", fallback: fallbackNote(r.failed) };
  return { source: "ai", result: { summary: r.data.summary, keep: r.data.keep.slice(0, 3), pieces: r.data.pieces.slice(0, 6).map(normPiece), source: "ai" } };
}

export async function explainTrend(trend: Trend, ownedNames: string[]): Promise<AiResult<TrendExplanation>> {
  const r = await structured({
    schema: TrendZ,
    system:
      "Explain a fashion trend briefly and show how to wear it with clothes the user already owns. Do not invent statistics or sales figures. Stage and longevity are editorial estimates.",
    text: JSON.stringify({
      trend: { name: trend.name, description: trend.description, stage: trend.stage, longevity: trend.longevity, keyGarments: trend.keyGarments.map((k) => k.description) },
      ownedPieces: ownedNames,
    }),
    effort: "low",
  });
  if ("failed" in r) return { result: mockTrendExplanation(trend, ownedNames), source: "mock", fallback: fallbackNote(r.failed) };
  return { source: "ai", result: { ...r.data, howToWear: r.data.howToWear.slice(0, 4), source: "ai" } };
}

export type OutfitPiece = Pick<Garment, "category" | "name" | "colorHex" | "pattern" | "styles">;

export async function completeLook(outfit: OutfitPiece[], aesthetics: Aesthetic[], paletteColours: string[], fit: FitProfile): Promise<AiResult<CompletionResult>> {
  const r = await structured({
    schema: CompleteZ,
    system:
      "You are styling an outfit the user already owns. Suggest 3 to 4 pieces to ADD that make it more aesthetically complete: fill missing roles (outerwear, shoes, bag, jewellery, belt), add one point of interest (colour, texture or proportion), and keep everything wearable together. " +
      "Descriptions must work as shopping search phrases on second-hand and high-street sites (e.g. 'black leather biker jacket'), 2 to 6 words, no brand names. Respect the user's fit preference in each silhouette.",
    text: JSON.stringify({
      outfit: outfit.map((g) => ({ category: g.category, name: g.name, colour: nameColour(g.colorHex), pattern: g.pattern, styles: g.styles })),
      userStyles: aesthetics,
      userPalette: paletteColours.map((h) => nameColour(h)),
      fitPreference: fit.fit,
      department: fit.department,
    }),
    effort: "medium",
  });
  if ("failed" in r) return { result: mockCompleteLook(outfit, aesthetics, paletteColours), source: "mock", fallback: fallbackNote(r.failed) };
  const additions: Addition[] = r.data.additions.slice(0, 4).map((a) => ({ ...normPiece(a), why: a.why.slice(0, 240) }));
  return { source: "ai", result: { direction: r.data.direction, additions, source: "ai" } };
}

/** Exposed for tests: every schema must convert to a structured-output format. */
export const SCHEMAS = { TagsZ, BreakdownZ, ColourZ, TranslationZ, TrendZ, CompleteZ };
