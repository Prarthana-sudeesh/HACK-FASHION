import { z } from "zod";
import { explainTrend } from "@/lib/server/ai";
import { errorResponse, guard, json, parseBody } from "@/lib/server/guard";
import { curatedTrends } from "@/lib/trends";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({ trendId: z.string().max(60), ownedNames: z.array(z.string().max(80)).max(8).default([]) });

export async function POST(req: Request) {
  const blocked = guard(req, { bucket: "ai" });
  if (blocked) return blocked;
  const parsed = await parseBody(req, Body, 64 * 1024);
  if ("error" in parsed) return parsed.error;
  const trend = curatedTrends().find((t) => t.id === parsed.data.trendId);
  if (!trend) return errorResponse("Unknown trend.", 404, "NOT_FOUND");
  return json(await explainTrend(trend, parsed.data.ownedNames));
}
