import { ValidationError, friendlyMessage, type ImageSource } from "clothsy-ai";
import { z } from "zod";
import { IMAGE_ID_RE, TRYON_ID_RE, createMockTryOn, getClothsy } from "@/lib/server/clothsy";
import { errorResponse, guard, json, parseBody, parseImage } from "@/lib/server/guard";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({
  // Exactly one person source: a fresh photo, an uploaded image id (24 h), or the
  // previous layer's try-on id. The server resolves that id itself: it never
  // accepts a result URL from the browser.
  person: z.union([
    z.object({ photo: z.string() }),
    z.object({ imageId: z.string().regex(IMAGE_ID_RE) }),
    z.object({ previousTryOnId: z.string().regex(TRYON_ID_RE) }),
  ]),
  garment: z.object({ image: z.string() }),
  title: z.string().max(120).optional(),
  consent: z.literal(true),
  idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{8,128}$/).optional(),
});

export async function POST(req: Request) {
  const blocked = guard(req, { bucket: "tryon" });
  if (blocked) return blocked;
  const parsed = await parseBody(req, Body);
  if ("error" in parsed) {
    return parsed.error;
  }
  const body = parsed.data;

  const garment = parseImage(body.garment.image);
  if ("error" in garment) return errorResponse(`Garment photo: ${garment.error}`, 400, "BAD_IMAGE");
  let personPhoto: ReturnType<typeof parseImage> | null = null;
  if ("photo" in body.person) {
    personPhoto = parseImage(body.person.photo);
    if ("error" in personPhoto) return errorResponse(`Your photo: ${personPhoto.error}`, 400, "BAD_IMAGE");
  }

  const clothsy = getClothsy();
  if (!clothsy) return json({ id: createMockTryOn(), mock: true });

  try {
    let person: ImageSource;
    let personImageId: string | undefined;
    if ("previousTryOnId" in body.person) {
      const prev = await clothsy.tryons.retrieve(body.person.previousTryOnId);
      if (prev.status !== "success" || !prev.resultUrl) {
        return errorResponse("The previous layer isn't ready or has expired. Start the outfit again.", 409, "PREVIOUS_NOT_READY");
      }
      person = { url: prev.resultUrl };
    } else if ("imageId" in body.person) {
      person = { imageId: body.person.imageId };
    } else {
      const p = personPhoto as Exclude<typeof personPhoto, null | { error: string }>;
      const uploaded = await clothsy.images.upload(p.bytes, { contentType: p.mediaType, filename: "person" });
      personImageId = uploaded.id;
      person = { imageId: uploaded.id };
    }
    const g = await clothsy.images.upload(garment.bytes, { contentType: garment.mediaType, filename: "garment" });
    const created = await clothsy.tryons.create({
      person,
      garment: { imageId: g.id },
      title: body.title,
      consent: true,
      idempotencyKey: body.idempotencyKey,
    });
    return json({ id: created.id, personImageId, mock: false });
  } catch (err) {
    const status = err instanceof ValidationError ? 400 : 502;
    return errorResponse(friendlyMessage(err), status, "TRYON_FAILED");
  }
}
