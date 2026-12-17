import { friendlyMessage } from "clothsy-ai";
import { TRYON_ID_RE, getClothsy, isMockId, mockStatus } from "@/lib/server/clothsy";
import { errorResponse, guard, json } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const blocked = guard(req);
  if (blocked) return blocked;
  const { id } = await ctx.params;
  if (!TRYON_ID_RE.test(id)) return errorResponse("Unknown try-on.", 400, "INVALID_ID");
  if (isMockId(id)) return json(mockStatus(id));
  const clothsy = getClothsy();
  if (!clothsy) return errorResponse("Try-on is in mock mode.", 400, "MOCK_MODE");
  try {
    const t = await clothsy.tryons.retrieve(id);
    return json({ status: t.status, resultUrl: t.resultUrl, message: t.status === "failed" ? "The try-on didn't work (no credit used). Try a clearer photo." : undefined, mock: false });
  } catch (err) {
    return errorResponse(friendlyMessage(err), 502, "STATUS_FAILED");
  }
}
