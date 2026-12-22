// Browser-side call and on-device persistence for the consultation.

import { ApiError, getPasscode } from "@/lib/api";
import type { Observation } from "./classify";

export async function requestObservation(image: string, lighting: string, signal?: AbortSignal): Promise<Observation> {
  let res: Response;
  try {
    res = await fetch("/api/ai/consultation", {
      method: "POST",
      headers: { "content-type": "application/json", "x-fitcheck-passcode": getPasscode() },
      body: JSON.stringify({ image, consent: true, lighting }),
      signal,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection.", 0, "NETWORK");
  }
  const body = (await res.json().catch(() => ({}))) as { observation?: Observation; error?: string; code?: string };
  if (!res.ok || !body.observation) throw new ApiError(body.error ?? "Something went wrong.", res.status, body.code ?? "ERROR");
  return body.observation;
}

// Only the colour observations are kept, never the photo.
const KEY = "fitcheck-consultation";

export function saveObservation(o: Observation): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {
    // Private browsing: the report simply isn't remembered.
  }
}

export function loadObservation(): Observation | null {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? "null") as Observation | null;
    return o && o.axes && o.reasoning && Array.isArray(o.caveats) ? o : null;
  } catch {
    return null;
  }
}

export const forgetObservation = (): void => localStorage.removeItem(KEY);
