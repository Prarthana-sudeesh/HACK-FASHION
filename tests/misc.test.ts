import { describe, expect, it } from "vitest";
import { sampleCloset } from "@/data/sampleCloset";
import { SCHEMA_VERSION, migrateCloset, migrateGarment, migrateProfile } from "@/lib/migrate";
import { mockBreakdown, mockTags, mockTranslate } from "@/lib/mocks";
import { switchOccasion } from "@/lib/occasion";
import { LinksProvider, buildLinks, buildQueries } from "@/lib/shopping";
import { planOutfits, tryOnSequence } from "@/lib/stylist";
import { planTryOn, stepKey } from "@/lib/tryon";

const closet = sampleCloset(new Date("2026-12-01T00:00:00Z"));
const byId = (id: string) => closet.find((g) => g.id === `sample-${id}`)!;

describe("IndexedDB migration v1 → v2", () => {
  it("keeps user data and infers new fields", () => {
    const v2 = migrateGarment({ id: "a", name: "Blue jeans", category: "bottom", color: "#4a6b8f", price: 50, wears: 3, image: "data:x" });
    expect(v2).toMatchObject({ id: "a", name: "Blue jeans", category: "bottom", colorHex: "#4a6b8f", price: 50, wears: 3, tagSource: "legacy" });
    expect(v2.occasions.length).toBeGreaterThan(0);
    expect(SCHEMA_VERSION).toBe(2);
  });
  it("is idempotent and drops junk", () => {
    const once = migrateCloset([{ id: "a", category: "nonsense", color: "zzz", name: "silk shirt" }, null, 4]);
    expect(once).toHaveLength(1);
    expect(once[0].category).toBe("top");
    expect(once[0].colorHex).toBe("#808080");
    expect(migrateCloset(once)).toEqual(once);
  });
  it("fills profile defaults", () => {
    expect(migrateProfile({ paletteId: "autumn" })).toMatchObject({ paletteId: "autumn", aesthetics: [], usePaletteInPlanner: false });
  });
});

describe("planner and occasion switcher", () => {
  it("plans distinct, explained outfits", () => {
    const picks = planOutfits(closet, { occasion: "work", tempC: 10, now: new Date("2026-12-01") }, 3);
    expect(picks).toHaveLength(3);
    expect(new Set(picks.map((p) => p.outfit.top ?? p.outfit.dress)).size).toBe(3);
    for (const p of picks) expect(p.factors.every((f) => f.reason.length > 0)).toBe(true);
  });
  it("swaps only the pieces that don't suit the new occasion", () => {
    const casual = [byId("white-tee"), byId("blue-jeans"), byId("white-trainers")];
    const r = switchOccasion(casual, "work", closet);
    expect(r.swaps.length).toBeGreaterThan(0);
    expect(r.garments.filter((x) => x.category !== "accessory").every((x) => x.category === "outerwear" || x.occasions.includes("work"))).toBe(true);
    expect(r.ok).toBe(true);
  });
  it("layers try-ons base first, outerwear last, and skips shoes", () => {
    const seq = tryOnSequence([byId("camel-coat"), byId("white-trainers"), byId("cream-knit"), byId("blue-jeans")]);
    expect(seq.map((g) => g.category)).toEqual(["bottom", "top", "outerwear"]);
  });
});

describe("try-on step cache", () => {
  const seq = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const future = new Date(Date.now() + 3_600_000).toISOString();
  it("charges one credit per uncached layer", () => {
    expect(planTryOn("p", seq, {}, false)).toEqual({ cachedSteps: 0, totalSteps: 3, cost: 3 });
    const cache = { [stepKey("p", ["a", "b", "c"], 1)]: { tryOnId: "t1", resultUrl: "u", mock: false, expiresAt: future } };
    expect(planTryOn("p", seq, cache, false).cost).toBe(2);
  });
  it("ignores expired, mock or other-person cache entries, and costs 0 in mock mode", () => {
    const old = { [stepKey("p", ["a"], 1)]: { tryOnId: "t1", resultUrl: "u", mock: false, expiresAt: "2000-01-01T00:00:00Z" } };
    expect(planTryOn("p", seq, old, false).cost).toBe(3);
    expect(planTryOn("q", seq, { [stepKey("p", ["a"], 1)]: { tryOnId: "t", resultUrl: null, mock: false, expiresAt: future } }, false).cost).toBe(3);
    expect(planTryOn("p", seq, {}, true).cost).toBe(0);
  });
});

describe("shopping links", () => {
  it("builds targeted second-hand queries and links without prices", async () => {
    const q = { description: "Camel wool coat", category: "outerwear" as const, colorHex: "#c19a6b", kind: "thrift" as const };
    expect(buildQueries(q)[0]).toBe("camel wool coat");
    expect(buildQueries(q)).toContain("vintage camel wool coat");
    const links = buildLinks(q);
    expect(links.map((l) => l.site)).toEqual(expect.arrayContaining(["Vinted", "Depop", "eBay (pre-owned)", "Oxfam Online Shop", "Etsy (vintage)"]));
    for (const l of links) expect(l.url).toMatch(/^https:\/\/[^ ]+$/);
    const res = await new LinksProvider().search(q);
    expect(res.products).toEqual([]);
  });
  it("adds budget retailers for budget searches", () => {
    const links = buildLinks({ description: "white tee", category: "top", kind: "budget" });
    expect(links.some((l) => !l.secondHand)).toBe(true);
  });
});

describe("deterministic mocks", () => {
  it("tags from colour and file name", () => {
    const t = mockTags("#4a6b8f", "blue_jeans_01.jpg");
    expect(t.category).toBe("bottom");
    expect(t.name).toBe("Blue jeans");
    expect(mockTags("#4a6b8f", "blue_jeans_01.jpg")).toEqual(t);
  });
  it("breaks down and translates deterministically", () => {
    const b = mockBreakdown(["#111111", "#f8f8f6"]);
    expect(b.source).toBe("mock");
    const tr = mockTranslate(b.pieces, "y2k");
    expect(tr.pieces).toHaveLength(b.pieces.length);
    expect(tr.pieces.every((p) => p.styles[0] === "y2k")).toBe(true);
  });
});
