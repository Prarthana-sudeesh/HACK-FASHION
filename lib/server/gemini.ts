// Google Gemini REST client. Server-only. Uses fetch, so there is no SDK dependency.
// The key is sent in a header, never in the URL, so it can't end up in logs.

export const GEMINI_MODELS = [process.env.GEMINI_MODEL, "gemini-3.5-flash", "gemini-3.5-flash-lite"].filter(
  (m): m is string => Boolean(m),
);

export type GeminiPart = { text: string } | { inline_data: { mime_type: string; data: string } };

export type GeminiOutcome<T> =
  | { ok: true; data: T; model: string }
  | { ok: false; reason: "no-key" | "rejected" | "restricted" | "quota" | "busy" | "blocked" | "network" | "bad-output" | "error"; detail: string };

export function geminiKey(): string | null {
  const k = process.env.GEMINI_API_KEY?.trim();
  return k ? k : null;
}

const SAFE_DETAIL = (msg: string, key: string | null) => (key ? msg.split(key).join("[key]") : msg).slice(0, 240);

/** One structured-output call. Tries each model in turn on busy or unavailable responses. */
export async function geminiJson<T>(opts: {
  system: string;
  parts: GeminiPart[];
  responseSchema: Record<string, unknown>;
  parse: (raw: unknown) => T;
  maxOutputTokens?: number;
  /** Ask for light reasoning, which answers much faster. Dropped automatically if a model won't take it. */
  fast?: boolean;
}): Promise<GeminiOutcome<T>> {
  const key = geminiKey();
  if (!key) return { ok: false, reason: "no-key", detail: "GEMINI_API_KEY is not set on the server." };

  let last: GeminiOutcome<T> = { ok: false, reason: "error", detail: "No model responded." };
  let fast = opts.fast ?? false;
  for (const model of GEMINI_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      let res: Response;
      try {
        res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: opts.system }] },
            contents: [{ role: "user", parts: opts.parts }],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: opts.responseSchema,
              temperature: 0.2,
              maxOutputTokens: opts.maxOutputTokens ?? 2048,
              ...(fast ? { thinkingConfig: { thinkingLevel: "low" } } : {}),
            },
          }),
          signal: AbortSignal.timeout(50_000),
        });
      } catch (err) {
        last = { ok: false, reason: "network", detail: SAFE_DETAIL(err instanceof Error ? err.message : "network error", key) };
        break;
      }

      if (res.status === 503 || res.status === 500) {
        last = { ok: false, reason: "busy", detail: `${model} is busy (HTTP ${res.status}).` };
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
        continue;
      }
      if (res.status === 404) {
        last = { ok: false, reason: "error", detail: `Model ${model} is not available to this key.` };
        break;
      }
      if (res.status === 429) return { ok: false, reason: "quota", detail: "Gemini quota or rate limit reached for this key." };
      if (res.status === 400 || res.status === 401) {
        const body = await res.text();
        const invalid = /API key not valid|API_KEY_INVALID|API key expired/i.test(body);
        if (!invalid && fast && /thinking/i.test(body)) {
          // This model doesn't take the thinking setting: ask again without it.
          fast = false;
          attempt--;
          continue;
        }
        return { ok: false, reason: invalid ? "rejected" : "error", detail: SAFE_DETAIL(invalid ? "Google rejected the API key (invalid or expired)." : body, key) };
      }
      if (res.status === 403) {
        return { ok: false, reason: "restricted", detail: "The key is restricted, or the Generative Language API is not enabled for its Google Cloud project." };
      }
      if (!res.ok) return { ok: false, reason: "error", detail: `Gemini returned HTTP ${res.status}.` };

      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
        promptFeedback?: { blockReason?: string };
      };
      if (json.promptFeedback?.blockReason) return { ok: false, reason: "blocked", detail: `Gemini blocked the request (${json.promptFeedback.blockReason}).` };
      const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      if (!text) return { ok: false, reason: "blocked", detail: `No output (finish reason: ${json.candidates?.[0]?.finishReason ?? "unknown"}).` };
      try {
        return { ok: true, data: opts.parse(JSON.parse(text)), model };
      } catch {
        return { ok: false, reason: "bad-output", detail: "Gemini returned an incomplete or malformed result." };
      }
    }
  }
  return last;
}
