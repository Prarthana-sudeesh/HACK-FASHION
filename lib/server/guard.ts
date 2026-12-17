// Shared safety checks for every API route: passcode, per-IP rate limit,
// body validation and image size/type checks. Server-only.

import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import type { z } from "zod";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const PASSCODE_HEADER = "x-glamsquad-passcode";

export function json<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: { "cache-control": "no-store" } });
}

export function errorResponse(message: string, status: number, code = "ERROR"): NextResponse {
  return json({ error: message, code }, status);
}

function passcodeOk(req: Request): boolean {
  const expected = process.env.DEMO_PASSCODE ?? "";
  if (!expected) return true;
  const given = req.headers.get(PASSCODE_HEADER) ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function passcodeRequired(): boolean {
  return Boolean(process.env.DEMO_PASSCODE);
}

// In-memory sliding window. Per server instance: good enough for a demo.
const hits = new Map<string, number[]>();
const HOUR = 3_600_000;

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "local").trim();
}

function rateLimited(req: Request, bucket: string): boolean {
  const limit = Number(process.env.RATE_LIMIT_PER_HOUR || 30);
  const key = `${bucket}:${clientIp(req)}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < HOUR);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

export function resetRateLimits(): void {
  hits.clear();
}

/**
 * Run the common checks. Returns an error response to send, or null to continue.
 * `bucket` turns on rate limiting for calls that cost money (try-on, AI).
 */
export function guard(req: Request, opts: { bucket?: "tryon" | "ai" | "shopping" } = {}): NextResponse | null {
  if (!passcodeOk(req)) return errorResponse("Enter the demo passcode to use this feature.", 401, "PASSCODE_REQUIRED");
  if (opts.bucket && rateLimited(req, opts.bucket)) {
    return errorResponse("You've hit the hourly limit for this demo. Please try again later.", 429, "RATE_LIMITED");
  }
  return null;
}

export async function parseBody<S extends z.ZodType>(req: Request, schema: S, maxBytes = 12 * 1024 * 1024): Promise<{ data: z.infer<S> } | { error: NextResponse }> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) return { error: errorResponse("Request is too large.", 413, "TOO_LARGE") };
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { error: errorResponse("Request body must be JSON.", 400, "BAD_JSON") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { error: errorResponse("Request is missing or has invalid fields.", 400, "INVALID_REQUEST") };
  return { data: parsed.data };
}

export interface ParsedImage {
  bytes: Uint8Array;
  mediaType: "image/jpeg" | "image/png";
  base64: string;
}

/** Decode a data URL and check it is a real JPEG/PNG of at most 4 MB. */
export function parseImage(dataUrl: string): ParsedImage | { error: string } {
  const m = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return { error: "Images must be JPEG or PNG." };
  const base64 = m[2];
  const bytes = new Uint8Array(Buffer.from(base64, "base64"));
  if (bytes.length > MAX_IMAGE_BYTES) return { error: "Images must be 4 MB or smaller." };
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isPng && !isJpeg) return { error: "That file isn't a valid JPEG or PNG." };
  return { bytes, mediaType: isPng ? "image/png" : "image/jpeg", base64 };
}
