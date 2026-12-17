// Server-side ShoppingProvider selection. Default: search links (no key).
// Optional: eBay Browse API (official) for real second-hand listings and prices.

import { z } from "zod";
import { LinksProvider, buildQueries, type ApiProduct, type ShoppingProvider, type ShoppingQuery, type ShoppingResult } from "@/lib/shopping";

const EbaySearchZ = z.object({
  itemSummaries: z
    .array(
      z.object({
        title: z.string(),
        itemWebUrl: z.string().url(),
        price: z.object({ value: z.string(), currency: z.string() }).optional(),
        condition: z.string().optional(),
        image: z.object({ imageUrl: z.string() }).optional(),
      }),
    )
    .optional(),
});

/**
 * eBay Browse API provider. Needs EBAY_CLIENT_ID and EBAY_CLIENT_SECRET.
 * Listing images are shown as thumbnails only, never used as try-on garments.
 */
export class EbayProvider implements ShoppingProvider {
  readonly id = "ebay";
  private token: { value: string; expires: number } | null = null;
  private readonly links = new LinksProvider();

  private async accessToken(): Promise<string> {
    if (this.token && this.token.expires > Date.now() + 60_000) return this.token.value;
    const basic = Buffer.from(`${process.env.EBAY_CLIENT_ID}:${process.env.EBAY_CLIENT_SECRET}`).toString("base64");
    const res = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
      method: "POST",
      headers: { authorization: `Basic ${basic}`, "content-type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope",
    });
    if (!res.ok) throw new Error(`eBay auth ${res.status}`);
    const body = z.object({ access_token: z.string(), expires_in: z.number() }).parse(await res.json());
    this.token = { value: body.access_token, expires: Date.now() + body.expires_in * 1000 };
    return body.access_token;
  }

  async search(q: ShoppingQuery): Promise<ShoppingResult> {
    const base = await this.links.search(q);
    try {
      const [query] = buildQueries(q);
      const url = new URL("https://api.ebay.com/buy/browse/v1/item_summary/search");
      url.searchParams.set("q", query);
      url.searchParams.set("limit", "6");
      if (q.kind === "thrift") url.searchParams.set("filter", "conditions:{USED}");
      const res = await fetch(url, {
        headers: {
          authorization: `Bearer ${await this.accessToken()}`,
          "x-ebay-c-marketplace-id": process.env.EBAY_MARKETPLACE_ID || "EBAY_GB",
        },
      });
      if (!res.ok) throw new Error(`eBay search ${res.status}`);
      const data = EbaySearchZ.parse(await res.json());
      const products: ApiProduct[] = (data.itemSummaries ?? [])
        .filter((i) => i.price && Number.isFinite(Number(i.price.value)))
        .map((i) => ({
          title: i.title,
          url: i.itemWebUrl,
          price: { value: Number(i.price?.value), currency: i.price?.currency ?? "" },
          condition: i.condition,
          imageUrl: i.image?.imageUrl,
          site: "eBay",
        }));
      return { ...base, provider: this.id, products, note: "Live listings and prices from the eBay Browse API. Other sites: compare on site." };
    } catch {
      return { ...base, note: "eBay is unavailable right now: showing search links instead. Prices: compare on site." };
    }
  }
}

let provider: ShoppingProvider | null = null;

export function shoppingProviderId(): string {
  return process.env.SHOPPING_PROVIDER === "ebay" && process.env.EBAY_CLIENT_ID && process.env.EBAY_CLIENT_SECRET ? "ebay" : "links";
}

export function getShoppingProvider(): ShoppingProvider {
  if (!provider) provider = shoppingProviderId() === "ebay" ? new EbayProvider() : new LinksProvider();
  return provider;
}
