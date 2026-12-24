"use client";
// Browser-side calls to our own API routes. Never talks to Clothsy or Anthropic directly.

import type { ColourAnalysis, Translation, TrendExplanation } from "./mocks";
import type { ShoppingQuery, ShoppingResult } from "./shopping";
import type { CompletionResult } from "./sourcing";
import type { Aesthetic, FitProfile, Garment, GarmentTags, InspirationBreakdown, InspirationPiece } from "./types";

const PASS_KEY = "fitcheck-passcode";

export function getPasscode(): string {
  if (typeof localStorage === "undefined") return "";
  return localStorage.getItem(PASS_KEY) ?? "";
}
export function setPasscode(p: string): void {
  localStorage.setItem(PASS_KEY, p);
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: { "content-type": "application/json", "x-fitcheck-passcode": getPasscode(), ...(init.headers ?? {}) },
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection.", 0, "NETWORK");
  }
  const body: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const b = body as { error?: string; code?: string };
    throw new ApiError(b.error ?? "Something went wrong.", res.status, b.code ?? "ERROR");
  }
  return body as T;
}

const post = <T>(path: string, data: unknown) => call<T>(path, { method: "POST", body: JSON.stringify(data) });

export interface Status {
  tryon: "live" | "mock";
  ai: "live" | "mock";
  model: string | null;
  shopping: string;
  passcodeRequired: boolean;
  colour?: "live" | "mock";
}
export interface AiResult<T> {
  result: T;
  source: "ai" | "mock";
  fallback?: string;
}

export const api = {
  status: () => call<Status>("/api/status"),
  checkPasscode: () => post<{ ok: boolean }>("/api/passcode", {}),
  credits: () => call<{ credits: number | null; mock: boolean }>("/api/credits"),
  startTryOn: (body: {
    person: { photo: string } | { imageId: string } | { previousTryOnId: string };
    garment: { image: string };
    title?: string;
    consent: true;
    idempotencyKey?: string;
  }) => post<{ id: string; personImageId?: string; mock: boolean }>("/api/tryon", body),
  tryOnStatus: (id: string) =>
    call<{ status: "pending" | "success" | "failed"; resultUrl: string | null; message?: string; mock: boolean }>(`/api/tryon/${encodeURIComponent(id)}`),
  scan: (image: string, kind: "photo" | "shop" = "photo") =>
    post<
      | { ok: true; items: (GarmentTags & { box: [number, number, number, number]; price?: number })[]; model: string }
      | { ok: false; reason: string; detail: string }
    >("/api/ai/scan", { image, consent: true, kind }),
  tag: (image: string, colorHex: string, hint: string) => post<AiResult<GarmentTags>>("/api/ai/tag", { image, colorHex, hint }),
  breakdown: (image: string, colours: string[]) => post<AiResult<InspirationBreakdown>>("/api/ai/breakdown", { image, colours }),
  colour: (body: { image: string; consent: true; avgHex: string; brightness: number; lighting: ColourAnalysis["lighting"] }) =>
    post<AiResult<ColourAnalysis>>("/api/ai/colour", body),
  translate: (pieces: InspirationPiece[], target: Aesthetic, paletteColours: string[], personal: Aesthetic[]) =>
    post<AiResult<Translation>>("/api/ai/translate", { pieces, target, paletteColours, personal }),
  trend: (trendId: string, ownedNames: string[]) => post<AiResult<TrendExplanation>>("/api/ai/trend", { trendId, ownedNames }),
  complete: (outfit: Pick<Garment, "category" | "name" | "colorHex" | "pattern" | "styles">[], aesthetics: Aesthetic[], paletteColours: string[], fit: FitProfile) =>
    post<AiResult<CompletionResult>>("/api/ai/complete", { outfit, aesthetics, paletteColours, fit }),
  shopping: (q: ShoppingQuery) => post<ShoppingResult>("/api/shopping", q),
};
