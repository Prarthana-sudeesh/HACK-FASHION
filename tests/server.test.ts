import { afterEach, describe, expect, it } from "vitest";
import { breakdownInspiration, tagGarment } from "@/lib/server/ai";
import { guard, parseImage, resetRateLimits } from "@/lib/server/guard";

const PNG_1PX =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

afterEach(() => {
  delete process.env.DEMO_PASSCODE;
  delete process.env.RATE_LIMIT_PER_HOUR;
  resetRateLimits();
});

describe("guard", () => {
  it("accepts real PNGs and rejects other data", () => {
    expect("bytes" in parseImage(PNG_1PX)).toBe(true);
    expect(parseImage("data:image/png;base64,aGVsbG8=")).toEqual({ error: "That file isn't a valid JPEG or PNG." });
    expect(parseImage("https://example.com/a.png")).toHaveProperty("error");
  });

  it("enforces the passcode when one is set", () => {
    process.env.DEMO_PASSCODE = "secret";
    expect(guard(new Request("http://x"))?.status).toBe(401);
    expect(guard(new Request("http://x", { headers: { "x-glamsquad-passcode": "secret" } }))).toBeNull();
  });

  it("rate-limits paid buckets per IP", () => {
    process.env.RATE_LIMIT_PER_HOUR = "2";
    const req = () => new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4" } });
    expect(guard(req(), { bucket: "tryon" })).toBeNull();
    expect(guard(req(), { bucket: "tryon" })).toBeNull();
    expect(guard(req(), { bucket: "tryon" })?.status).toBe(429);
    expect(guard(req(), { bucket: "ai" })).toBeNull();
  });
});

describe("AI layer without a key", () => {
  it("falls back to deterministic mocks", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const img = parseImage(PNG_1PX);
    if ("error" in img) throw new Error("bad fixture");
    const t = await tagGarment(img, "#c19a6b", "camel coat.png");
    expect(t.source).toBe("mock");
    expect(t.result.category).toBe("outerwear");
    const b = await breakdownInspiration(img, ["#111111"]);
    expect(b.source).toBe("mock");
    expect(b.fallback).toMatch(/key not set/);
  });
});

describe("structured output schemas", () => {
  it("convert to the API's JSON schema format", async () => {
    const { zodOutputFormat } = await import("@anthropic-ai/sdk/helpers/zod");
    const { SCHEMAS } = await import("@/lib/server/ai");
    for (const [name, schema] of Object.entries(SCHEMAS)) {
      const fmt = zodOutputFormat(schema) as unknown as { schema?: unknown; type?: string };
      expect(fmt, name).toBeTruthy();
      expect(JSON.stringify(fmt)).toContain("properties");
    }
  });
});
