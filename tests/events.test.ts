import { describe, expect, it } from "vitest";
import { sampleCloset } from "@/data/sampleCloset";
import { EVENTS, codeForLevel, excludedReason, garmentFormality, inferDressCode, matchEvent, planEvent, venueById, dressCodeById, eventById, daysUntil } from "@/lib/events";
import { g } from "./helpers";

const closet = sampleCloset(new Date("2026-12-01T00:00:00Z"));

describe("event catalogue", () => {
  it("has unique ids and covers every category", () => {
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    expect(new Set(EVENTS.map((e) => e.category)).size).toBe(8);
  });
  it("matches free text to events", () => {
    expect(matchEvent("my niece's christening")?.id).toBe("baptism");
    expect(matchEvent("Christmas dinner at Gran's")?.id).toBe("christmas-dinner");
    expect(matchEvent("NYE on a rooftop")?.id).toBe("nye-party");
    expect(matchEvent("my sister's wedding")?.id).toBe("wedding-day");
    expect(matchEvent("black tie wedding in June")?.id).toBe("black-tie-wedding");
    expect(matchEvent("football match")?.id).toBe("sports-match");
    expect(matchEvent("zzz")).toBeNull();
  });
});

describe("dress code", () => {
  it("uses the invitation when there is one", () => {
    const d = inferDressCode({ eventId: "birthday-party", venueId: "home", dressCode: "black-tie" });
    expect(d.code.id).toBe("black-tie");
    expect(d.inferred).toBe(false);
  });
  it("infers from event, venue and time", () => {
    expect(inferDressCode({ eventId: "birthday-party", venueId: "home" }).code.id).toBe("smart-casual");
    expect(inferDressCode({ eventId: "birthday-party", venueId: "hotel" }).level).toBeGreaterThan(inferDressCode({ eventId: "birthday-party", venueId: "home" }).level);
    expect(inferDressCode({ eventId: "gala", venueId: "hotel" }).code.id).toBe("black-tie");
    expect(inferDressCode({ eventId: "job-interview", venueId: "office" }).code.id).toBe("business");
  });
  it("venue only nudges: a gala at home is still formal", () => {
    expect(inferDressCode({ eventId: "gala", venueId: "home" }).level).toBeGreaterThanOrEqual(4);
  });
  it("never guesses white tie", () => {
    expect(codeForLevel(5).id).toBe("black-tie");
    expect(codeForLevel(5, true).id).toBe("white-tie");
  });
});

describe("garment rules", () => {
  it("rates jeans and trainers as casual", () => {
    const jeans = closet.find((x) => x.id === "sample-blue-jeans")!;
    expect(garmentFormality(jeans).hi).toBeLessThan(3);
  });
  it("keeps white off wedding guests", () => {
    const whiteDress = g({ category: "dress", colorHex: "#fbfbf8", name: "White midi dress", occasions: ["party", "formal"] });
    const wedding = eventById("wedding-day")!;
    const code = dressCodeById("cocktail");
    expect(excludedReason(whiteDress, wedding, code, 3.6, venueById("unknown"))).toMatch(/white/);
  });
  it("drops denim at cocktail", () => {
    const jeans = g({ category: "bottom", colorHex: "#4a6b8f", name: "Black jeans", occasions: ["party", "casual"] });
    expect(excludedReason(jeans, eventById("cocktail-party")!, dressCodeById("cocktail"), 3.7, venueById("unknown"))).toMatch(/denim/);
  });
});

describe("planEvent", () => {
  it("dresses a Christmas dinner from the sample closet", () => {
    const plan = planEvent(closet, { eventId: "christmas-dinner", venueId: "home", tempC: 5 });
    expect(plan.picks.length).toBeGreaterThan(0);
    expect(plan.status).not.toBe("none");
    expect(plan.colours.prefer.length).toBeGreaterThan(0);
  });
  it("keeps trainers and denim out of a cocktail party", () => {
    const plan = planEvent(closet, { eventId: "cocktail-party", venueId: "cocktail-bar", tempC: 15 });
    for (const p of plan.picks) {
      expect(p.garments.some((x) => /jeans|trainers/i.test(x.name))).toBe(false);
    }
  });
  it("is sorry and builds shopping searches when nothing fits", () => {
    const casual = [
      g({ category: "top", colorHex: "#f8f8f6", name: "White tee", occasions: ["casual"] }),
      g({ category: "bottom", colorHex: "#4a6b8f", name: "Blue jeans", occasions: ["casual"] }),
      g({ category: "shoes", colorHex: "#f5f5f5", name: "White trainers", occasions: ["casual", "sport"] }),
    ];
    const plan = planEvent(casual, { eventId: "gala", venueId: "hotel", tempC: 10 });
    expect(plan.status).toBe("none");
    expect(plan.headline).toMatch(/^Sorry/);
    const slots = plan.missing.filter((m) => m.required).map((m) => m.slot);
    expect(slots).toContain("dress");
    expect(slots).toContain("shoes");
    expect(plan.missing.every((m) => m.query.description.length > 0)).toBe(true);
  });
  it("asks for the missing half of an outfit", () => {
    const halves = [
      g({ category: "top", colorHex: "#1f2a44", name: "Navy silk blouse", occasions: ["work", "formal"] }),
      g({ category: "shoes", colorHex: "#141414", name: "Black loafers", occasions: ["work", "formal"] }),
    ];
    const plan = planEvent(halves, { eventId: "job-interview", venueId: "office", tempC: 15 });
    expect(plan.status).toBe("none");
    expect(plan.missing[0].slot).toBe("bottom");
  });
  it("suggests a cover-up at a baptism when there's no layer", () => {
    const noLayer = closet.filter((x) => x.category !== "outerwear");
    const plan = planEvent(noLayer, { eventId: "baptism", venueId: "worship", tempC: 18 });
    expect(plan.missing.some((m) => m.slot === "outerwear" && !m.required)).toBe(true);
  });
});

describe("event-specific behaviour", () => {
  it("asks for separates, not a dress, for a hike", () => {
    const plan = planEvent(closet, { eventId: "hike", venueId: "mountain", tempC: 8 });
    const slots = plan.missing.filter((m) => m.required).map((m) => m.slot);
    expect(slots).not.toContain("dress");
    expect(slots).toEqual(expect.arrayContaining(["top", "bottom"]));
  });
  it("prefers plain pieces at a funeral", () => {
    const plan = planEvent(closet, { eventId: "funeral", venueId: "worship", tempC: 8 });
    expect(plan.picks[0].garments.some((x) => x.pattern === "floral")).toBe(false);
  });
});

describe("white tie", () => {
  it("won't pass off separates or a slip dress as white tie", () => {
    const plan = planEvent(closet, { eventId: "gala", venueId: "hotel", dressCode: "white-tie", tempC: 6 });
    expect(plan.status).toBe("none");
    expect(plan.missing[0].query.description).toMatch(/gown/);
  });
});

describe("daysUntil", () => {
  it("counts calendar days", () => {
    expect(daysUntil("2026-12-25", new Date("2026-12-21T15:00:00"))).toBe(4);
    expect(daysUntil(undefined)).toBeNull();
  });
});
