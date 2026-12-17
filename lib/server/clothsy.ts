// Clothsy AI client wrapper with a mock mode for keyless demos. Server-only.

import { Clothsy } from "clothsy-ai";

let client: Clothsy | null = null;

export function clothsyConfigured(): boolean {
  return Boolean(process.env.CLOTHSY_API_KEY);
}

export function getClothsy(): Clothsy | null {
  if (!clothsyConfigured()) return null;
  if (!client) client = new Clothsy({ apiKey: process.env.CLOTHSY_API_KEY, maxRetries: 2 });
  return client;
}

// ---------- Mock mode ----------

const MOCK_DELAY_MS = 1500;
const mockTryOns = new Map<string, number>();

export function createMockTryOn(): string {
  const id = `mock_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  mockTryOns.set(id, Date.now());
  return id;
}

export function isMockId(id: string): boolean {
  return id.startsWith("mock_");
}

export function mockStatus(id: string): { status: "pending" | "success" | "failed"; resultUrl: null; mock: true; message?: string } {
  const started = mockTryOns.get(id);
  if (started === undefined) return { status: "success", resultUrl: null, mock: true }; // server restarted: treat as done
  return Date.now() - started < MOCK_DELAY_MS ? { status: "pending", resultUrl: null, mock: true } : { status: "success", resultUrl: null, mock: true };
}

export const TRYON_ID_RE = /^[A-Za-z0-9_-]{4,80}$/;
export const IMAGE_ID_RE = /^img_[A-Za-z0-9_-]{2,80}$/;
