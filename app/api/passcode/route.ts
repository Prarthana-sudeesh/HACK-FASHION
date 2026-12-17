import { guard, json } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

/** Checks the passcode header; the client stores it locally once accepted. */
export function POST(req: Request) {
  const blocked = guard(req);
  return blocked ?? json({ ok: true });
}
