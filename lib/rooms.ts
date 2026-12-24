// The studio is split into five rooms. Each room has its own colour theme,
// print and floating object, and groups the pages that belong together.

import type { PrintId } from "./prints";

export type RoomId = "wardrobe" | "styling" | "colour" | "trends" | "thrift";
export type Prop = "hanger" | "heel" | "lipstick" | "sunglasses" | "tag";

export interface Room {
  id: RoomId;
  number: number;
  name: string;
  /** Short label for the main menu. */
  short: string;
  blurb: string;
  print: PrintId;
  prop: Prop;
  ticker: string[];
  links: { href: string; label: string }[];
}

export const ROOMS: Room[] = [
  {
    id: "wardrobe",
    number: 1,
    name: "The Wardrobe",
    short: "Wardrobe",
    blurb: "Your digital closet, auto-tagged, plus insights on what you actually wear.",
    print: "tartan",
    prop: "hanger",
    ticker: ["Shop your own closet first.", "Every piece, tagged.", "Cost per wear, not price tag.", "Forgotten pieces, found."],
    links: [
      { href: "/closet", label: "Closet" },
      { href: "/closet/scan", label: "Add from photos" },
      { href: "/closet/shop", label: "Wishlist" },
      { href: "/plan", label: "Plan my week" },
      { href: "/capsule", label: "Capsule" },
      { href: "/insights", label: "Insights" },
    ],
  },
  {
    id: "styling",
    number: 2,
    name: "The Styling Suite",
    short: "Styling",
    blurb: "Build outfits, recreate a Pinterest look, check a purchase and try it all on.",
    print: "leopard",
    prop: "heel",
    ticker: ["See it on you before you buy.", "Pinterest to reality.", "Your closet, tried on.", "Outfits with a reason."],
    links: [
      { href: "/stylist", label: "Stylist" },
      { href: "/events", label: "Event stylist" },
      { href: "/inspire", label: "Pinterest to Reality" },
      { href: "/complete", label: "Complete the look" },
      { href: "/closet/buy", label: "Should I buy this?" },
    ],
  },
  {
    id: "colour",
    number: 3,
    name: "The Colour Lab",
    short: "Color Analysis",
    blurb: "Find your seasonal palette and see the colour gaps in your closet.",
    print: "polka",
    prop: "lipstick",
    ticker: ["Know your palette.", "Colour is a feeling.", "Mind the gaps.", "Wear what makes you glow."],
    links: [{ href: "/colour/consultation", label: "Consultation" }],
  },
  {
    id: "trends",
    number: 4,
    name: "The Trend Runway",
    short: "Trends",
    blurb: "Trends ranked by how well they suit what you already own.",
    print: "houndstooth",
    prop: "sunglasses",
    ticker: ["Trends, filtered for you.", "Wear it your way.", "Ranked by your closet.", "Front row, from your wardrobe."],
    links: [{ href: "/trends", label: "Trends" }],
  },
  {
    id: "thrift",
    number: 5,
    name: "The Thrift Corner",
    short: "Thrift",
    blurb: "Second-hand searches, thrift compatibility and the water and CO₂ you save.",
    print: "denim",
    prop: "tag",
    ticker: ["Second-hand first.", "Less water, less CO₂.", "Vintage, verified.", "Thrift with intent."],
    links: [{ href: "/thrift", label: "Conscious Finds" }],
  },
];

/** The room a path belongs to, or null for the studio home. Longest match wins. */
export function roomForPath(path: string): Room | null {
  let best: { room: Room; len: number } | null = null;
  for (const room of ROOMS) {
    for (const l of room.links) {
      if ((path === l.href || path.startsWith(`${l.href}/`)) && (!best || l.href.length > best.len)) best = { room, len: l.href.length };
    }
  }
  return best?.room ?? null;
}

export const STUDIO_TICKER = ["Your closet, tried on.", "Style what you own.", "Buy less, better.", "See it on you first.", "Complete the look.", "Five rooms. One closet."];
