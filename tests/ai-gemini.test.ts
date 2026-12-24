import { afterEach, describe, expect, it, vi } from "vitest";
import { SCHEMAS, aiConfigured, aiModel, geminiSchema, tagGarment } from "@/lib/server/ai";

const img = { mediaType: "image/jpeg" as const, base64: "AAAA" };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Gemini fallback for the AI features", () => {
  it("turns every zod schema into Gemini's schema format", () => {
    for (const s of Object.values(SCHEMAS)) {
      const g = geminiSchema(s);
      expect(g.type).toBe("OBJECT");
      expect(JSON.stringify(g)).not.toMatch(/\$schema|additionalProperties|"type":"[a-z]/);
    }
    const tags = geminiSchema(SCHEMAS.TagsZ) as { properties: Record<string, { type: string; enum?: string[] }>; required: string[] };
    expect(tags.properties.category.enum?.length).toBeGreaterThan(3);
    expect(tags.properties.styles.type).toBe("ARRAY");
    expect(tags.required).toContain("warmth");
  });

  it("counts as live with only a Gemini key", () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "g-key");
    expect(aiConfigured()).toBe(true);
    expect(aiModel()).toBe("gemini");
  });

  it("tags a garment through Gemini when there's no Anthropic key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "g-key");
    const out = { name: "Navy wool coat", category: "outerwear", colorHex: "#1f2a44", pattern: "solid", styles: ["classic"], occasions: ["work"], warmth: 4.4 };
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await tagGarment(img, "#000000", "coat.jpg");
    expect(r.source).toBe("ai");
    expect(r.result.name).toBe("Navy wool coat");
    expect(r.result.warmth).toBe(4);
    expect(String(fetchMock.mock.calls[0][0])).toContain("generativelanguage.googleapis.com");
  });

  it("falls back to the mock when neither key is set", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    const r = await tagGarment(img, "#c19a6b", "coat.jpg");
    expect(r.source).toBe("mock");
  });
});
