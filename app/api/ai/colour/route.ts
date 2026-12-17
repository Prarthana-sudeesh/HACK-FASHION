import { z } from "zod";
import { analyseColour } from "@/lib/server/ai";
import { errorResponse, guard, json, parseBody, parseImage } from "@/lib/server/guard";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({
  image: z.string(),
  consent: z.literal(true),
  avgHex: z.string().max(9),
  brightness: z.number().min(0).max(255),
  lighting: z.enum(["ok", "too-dark", "too-bright", "colour-cast"]),
});

export async function POST(req: Request) {
  const blocked = guard(req, { bucket: "ai" });
  if (blocked) return blocked;
  const parsed = await parseBody(req, Body);
  if ("error" in parsed) return parsed.error;
  const image = parseImage(parsed.data.image);
  if ("error" in image) return errorResponse(image.error, 400, "BAD_IMAGE");
  const { avgHex, brightness, lighting } = parsed.data;
  return json(await analyseColour(image, avgHex, brightness, lighting));
}
