import { z } from "zod";
import { guard, json, parseBody } from "@/lib/server/guard";
import { getShoppingProvider } from "@/lib/server/shopping";
import { CATEGORIES, PATTERNS } from "@/lib/types";

export const dynamic = "force-dynamic";

const Body = z.object({
  description: z.string().min(1).max(200),
  category: z.enum(CATEGORIES),
  colorHex: z.string().max(9).optional(),
  pattern: z.enum(PATTERNS).optional(),
  kind: z.enum(["thrift", "budget"]),
});

export async function POST(req: Request) {
  const blocked = guard(req, { bucket: "shopping" });
  if (blocked) return blocked;
  const parsed = await parseBody(req, Body, 16 * 1024);
  if ("error" in parsed) return parsed.error;
  return json(await getShoppingProvider().search(parsed.data));
}
