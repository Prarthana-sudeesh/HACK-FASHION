import { friendlyMessage } from "clothsy-ai";
import { getClothsy } from "@/lib/server/clothsy";
import { errorResponse, guard, json } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const blocked = guard(req);
  if (blocked) return blocked;
  const clothsy = getClothsy();
  if (!clothsy) return json({ credits: null, mock: true });
  try {
    return json({ credits: await clothsy.account.credits(), mock: false });
  } catch (err) {
    return errorResponse(friendlyMessage(err), 502, "CREDITS_UNAVAILABLE");
  }
}
