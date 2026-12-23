import { afterEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/ai/consultation/route";
import { capsuleFor, checkColour, outfitCount } from "@/lib/consultation/check";
import { classify, rankSeasons, type Observation } from "@/lib/consultation/classify";
import { SEASONS } from "@/lib/consultation/seasons";
import { toResult } from "@/lib/server/consultation";
import { resetRateLimits } from "@/lib/server/guard";

const observation = (over: Partial<Observation> = {}): Observation => ({
  source: "ai",
  axes: { temperature: 1, value: -0.3, chroma: -0.2, contrast: 0.5 },
  skinDepth: "medium",
  hair: "brown",
  eyes: "brown",
  reliability: 0.9,
  reasoning: { undertone: "", value: "", chroma: "", contrast: "" },
  caveats: [],
  ...over,
});

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const post = (body: unknown) => POST(new Request("http://x/api/ai/consultation", { method: "POST", body: JSON.stringify(body) }));

const raw = {
  usable: true, issues: [] as never[], temperature: 3, value: 0, chroma: 0, contrast: 0.5, skinDepth: "deep" as const,
  hair: "black", eyes: "dark brown", reliability: 0.8, undertoneReason: "a", valueReason: "b", chromaReason: "c", contrastReason: "d",
  signature: [{ name: "warm brown", hex: "#8a5a3c" }, { name: "ivory", hex: "#f3e6d0" }, { name: "deep brown", hex: "#3b2a20" }, { name: "rose", hex: "#c7796a" }],
};

afterEach(() => resetRateLimits());

describe("season data", () => {
  it("has twelve complete seasons with valid hex codes", () => {
    expect(SEASONS).toHaveLength(12);
    for (const s of SEASONS) {
      expect([s.best.length, s.neutrals.length, s.caution.length, s.outfits.length]).toEqual([12, 6, 5, 4]);
      const all = [...s.best, ...s.neutrals, ...s.caution, ...s.makeup.lips, ...s.makeup.blush, ...s.makeup.eyes, ...s.outfits.flatMap((o) => o.colours)];
      for (const c of all) expect(c.hex).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

describe("classify", () => {
  it("maps each season's own position back to itself", () => {
    for (const s of SEASONS) expect(rankSeasons(s.axes)[0].season.id).toBe(s.id);
  });

  it("is conclusive for strong evidence and not for weak", () => {
    expect(classify(observation())).toMatchObject({ season: { id: "true-autumn" }, undertone: "warm", conclusive: true });
    expect(classify(observation({ reliability: 0.3 })).conclusive).toBe(false);
  });

  it("does not let skin depth decide undertone", () => {
    const deepCool = classify(observation({ skinDepth: "very deep", axes: { temperature: -0.6, value: -0.9, chroma: 0.3, contrast: 0.7 } }));
    expect(deepCool).toMatchObject({ undertone: "cool", season: { family: "winter" } });
  });
});

describe("AI observation", () => {
  it("clamps scores", () => {
    const r = toResult(raw);
    expect(r.ok && r.observation.axes.temperature).toBe(1);
  });

  it("gives no result for a possible minor or an unusable photo", () => {
    expect(toResult({ ...raw, issues: ["possible-minor"] as never[] })).toMatchObject({ ok: false, code: "UNSUITABLE" });
    expect(toResult({ ...raw, usable: false })).toMatchObject({ ok: false, code: "UNSUITABLE" });
  });

  it("requires consent", async () => {
    expect((await post({ image: PNG, lighting: "ok" })).status).toBe(400);
  });

  it("never invents a result when AI is unavailable", async () => {
    const key = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    const res = await post({ image: PNG, consent: true, lighting: "ok" });
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: "UNAVAILABLE" });
    if (key) process.env.GEMINI_API_KEY = key;
  });
});

describe("colour check and capsule", () => {
  const season = SEASONS.find((x) => x.id === "true-winter")!;

  it("loves palette colours and keeps caution colours away from the face", () => {
    expect(checkColour(season.best[1].hex, season).verdict).toBe("love");
    expect(checkColour(season.caution[1].hex, season).verdict).toBe("away");
  });

  it("builds twelve pieces for every season and counts outfits", () => {
    for (const s of SEASONS) expect(capsuleFor(s)).toHaveLength(12);
    expect(outfitCount(capsuleFor(season))).toBe((4 * 3 + 1) * 3);
    expect(outfitCount([])).toBe(0);
  });
});
