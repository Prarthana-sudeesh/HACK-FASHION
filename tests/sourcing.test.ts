import { describe, expect, it } from "vitest";
import { mockCompleteLook } from "@/lib/mocks";
import { additionPhrase, fitProfileOf, letterSize, sizeFor, sourceLinks } from "@/lib/sourcing";
import type { FitProfile } from "@/lib/types";

const fit: FitProfile = { department: "womenswear", fit: "oversized", sizes: { top: "m", bottom: "W30", shoes: "UK 7" } };
const jacket = { category: "outerwear" as const, description: "Leather biker jacket", colorHex: "#111111" };

describe("complete the look: sourcing", () => {
  it("fills defaults for profiles saved before sizes existed", () => {
    expect(fitProfileOf({})).toEqual({ department: "any", fit: "regular", sizes: {} });
  });

  it("maps categories to the right size and recognises letter sizes", () => {
    expect(sizeFor("outerwear", fit)).toBe("m");
    expect(sizeFor("bottom", fit)).toBe("W30");
    expect(sizeFor("accessory", fit)).toBeUndefined();
    expect(letterSize("m")).toBe("M");
    expect(letterSize("UK 10")).toBeUndefined();
  });

  it("adds fit words only where they describe the garment", () => {
    expect(additionPhrase(jacket, fit)).toBe("oversized black leather biker jacket");
    expect(additionPhrase({ category: "shoes", description: "chelsea boots", colorHex: "#111111" }, fit)).toBe("black chelsea boots");
  });

  it("puts size in Depop and Vinted search text, and an exact size filter on Aelfric Eden", () => {
    const thrift = sourceLinks(jacket, fit, "thrift");
    expect(thrift.map((l) => l.site)).toEqual(["Depop", "Vinted"]);
    for (const l of thrift) {
      expect(l.query).toBe("womens oversized black leather biker jacket size m");
      expect(l.sizeHandling).toBe("text");
    }
    const fresh = sourceLinks(jacket, fit, "new");
    expect(fresh.map((l) => l.site)).toEqual(["ASOS", "Aelfric Eden"]);
    const ae = fresh.find((l) => l.site === "Aelfric Eden");
    expect(ae?.url).toContain("filter.v.option.size=M");
    expect(ae?.sizeHandling).toBe("filter");
    expect(fresh.find((l) => l.site === "ASOS")?.sizeHandling).toBe("none");
    for (const l of [...thrift, ...fresh]) expect(l.url).toMatch(/^https:\/\/[^ ]+$/);
  });

  it("skips the size filter for non-letter sizes", () => {
    const ae = sourceLinks({ category: "bottom", description: "cargo trousers", colorHex: "#6b6b2f" }, fit, "new").find((l) => l.site === "Aelfric Eden");
    expect(ae?.url).not.toContain("filter.v.option.size");
    expect(ae?.sizeHandling).toBe("none");
  });
});

describe("complete the look: mock stylist", () => {
  it("fills missing roles deterministically and never repeats an owned category's gap", () => {
    const outfit = [
      { category: "top" as const, colorHex: "#f8f8f6", styles: ["minimalist" as const] },
      { category: "bottom" as const, colorHex: "#1f1f1f", styles: ["minimalist" as const] },
    ];
    const a = mockCompleteLook(outfit, []);
    expect(a).toEqual(mockCompleteLook(outfit, []));
    expect(a.source).toBe("mock");
    const cats = a.additions.map((x) => x.category);
    expect(cats).toEqual(expect.arrayContaining(["outerwear", "shoes", "accessory"]));
    expect(cats).not.toContain("top");
    expect(a.additions.length).toBeGreaterThanOrEqual(3);
    for (const x of a.additions) expect(x.why.length).toBeGreaterThan(10);
  });
  it("uses the user's lead aesthetic", () => {
    const r = mockCompleteLook([{ category: "dress", colorHex: "#111111", styles: [] }], ["edgy"]);
    expect(r.additions.some((x) => /biker|chelsea|studded|chain/.test(x.description))).toBe(true);
  });
});
