import { z } from "zod";
import { completeLook } from "@/lib/server/ai";
import { guard, json, parseBody } from "@/lib/server/guard";
import { AESTHETICS, CATEGORIES, DEPARTMENTS, FITS, PATTERNS } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Piece = z.object({
  category: z.enum(CATEGORIES),
  name: z.string().max(80),
  colorHex: z.string().max(9),
  pattern: z.enum(PATTERNS),
  styles: z.array(z.enum(AESTHETICS)).max(5),
});
const Size = z.string().max(12).optional();
const Body = z.object({
  outfit: z.array(Piece).min(1).max(6),
  aesthetics: z.array(z.enum(AESTHETICS)).max(12).default([]),
  paletteColours: z.array(z.string().max(9)).max(12).default([]),
  fit: z.object({
    department: z.enum(DEPARTMENTS),
    fit: z.enum(FITS),
    sizes: z.object({ top: Size, bottom: Size, dress: Size, shoes: Size }),
  }),
});

export async function POST(req: Request) {
  const blocked = guard(req, { bucket: "ai" });
  if (blocked) return blocked;
  const parsed = await parseBody(req, Body, 64 * 1024);
  if ("error" in parsed) return parsed.error;
  const { outfit, aesthetics, paletteColours, fit } = parsed.data;
  return json(await completeLook(outfit, aesthetics, paletteColours, fit));
}
