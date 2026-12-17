import { z } from "zod";
import { translateAesthetic } from "@/lib/server/ai";
import { guard, json, parseBody } from "@/lib/server/guard";
import { AESTHETICS, CATEGORIES, PATTERNS } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Piece = z.object({
  category: z.enum(CATEGORIES),
  description: z.string().max(200),
  colorHex: z.string().max(9),
  colorName: z.string().max(40),
  pattern: z.enum(PATTERNS),
  silhouette: z.string().max(200),
  styles: z.array(z.enum(AESTHETICS)).max(5),
});
const Body = z.object({
  pieces: z.array(Piece).min(1).max(8),
  target: z.enum(AESTHETICS),
  paletteColours: z.array(z.string().max(9)).max(12).default([]),
  personal: z.array(z.enum(AESTHETICS)).max(12).default([]),
});

export async function POST(req: Request) {
  const blocked = guard(req, { bucket: "ai" });
  if (blocked) return blocked;
  const parsed = await parseBody(req, Body, 256 * 1024);
  if ("error" in parsed) return parsed.error;
  const { pieces, target, paletteColours, personal } = parsed.data;
  return json(await translateAesthetic(pieces, target, paletteColours, personal));
}
