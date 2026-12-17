import { z } from "zod";
import { tagGarment } from "@/lib/server/ai";
import { errorResponse, guard, json, parseBody, parseImage } from "@/lib/server/guard";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({ image: z.string(), colorHex: z.string().max(9), hint: z.string().max(120).default("") });

export async function POST(req: Request) {
  const blocked = guard(req, { bucket: "ai" });
  if (blocked) return blocked;
  const parsed = await parseBody(req, Body);
  if ("error" in parsed) return parsed.error;
  const image = parseImage(parsed.data.image);
  if ("error" in image) return errorResponse(image.error, 400, "BAD_IMAGE");
  return json(await tagGarment(image, parsed.data.colorHex, parsed.data.hint));
}
