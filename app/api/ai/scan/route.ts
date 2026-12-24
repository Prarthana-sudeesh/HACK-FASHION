import { z } from "zod";
import { scanPhoto } from "@/lib/server/scan";
import { errorResponse, guard, json, parseBody, parseImage } from "@/lib/server/guard";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// The photo is sent to Gemini and not kept. consent must be true: the page
// only calls this after the person has agreed (or, for a shop screenshot,
// pressed the button that says it goes to AI).
const Body = z.object({ image: z.string(), consent: z.literal(true), kind: z.enum(["photo", "shop"]).default("photo") });

export async function POST(req: Request) {
  const blocked = guard(req, { bucket: "ai" });
  if (blocked) return blocked;
  const parsed = await parseBody(req, Body);
  if ("error" in parsed) return parsed.error;
  const image = parseImage(parsed.data.image);
  if ("error" in image) return errorResponse(image.error, 400, "BAD_IMAGE");
  return json(await scanPhoto(image, parsed.data.kind));
}
