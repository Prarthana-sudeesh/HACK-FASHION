import { z } from "zod";
import { observeColouring } from "@/lib/server/consultation";
import { errorResponse, guard, json, parseBody, parseImage } from "@/lib/server/guard";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// The photo is held in memory for this one request: never written or logged here.
const Body = z.object({
  image: z.string(),
  consent: z.literal(true),
  lighting: z.enum(["ok", "too-dark", "too-bright", "colour-cast"]),
});

export async function POST(req: Request) {
  const blocked = guard(req, { bucket: "ai" });
  if (blocked) return blocked;
  const parsed = await parseBody(req, Body);
  if ("error" in parsed) return parsed.error;
  const image = parseImage(parsed.data.image);
  if ("error" in image) return errorResponse(image.error, 400, "BAD_IMAGE");
  const result = await observeColouring(image, `An on-device lighting check reported: ${parsed.data.lighting}.`);
  if (!result.ok) return errorResponse(result.message, result.code === "UNSUITABLE" ? 422 : 503, result.code);
  return json({ observation: result.observation });
}
