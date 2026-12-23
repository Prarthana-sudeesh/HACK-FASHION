import { aiConfigured, aiModel } from "@/lib/server/ai";
import { clothsyConfigured } from "@/lib/server/clothsy";
import { geminiKey } from "@/lib/server/gemini";
import { json, passcodeRequired } from "@/lib/server/guard";
import { shoppingProviderId } from "@/lib/server/shopping";

export const dynamic = "force-dynamic";

/** Which features are live or mocked. Booleans only: never returns key material. */
export function GET() {
  return json({
    tryon: clothsyConfigured() ? "live" : "mock",
    ai: aiConfigured() ? "live" : "mock",
    model: aiConfigured() ? aiModel() : null,
    colour: geminiKey() ? "live" : "mock",
    shopping: shoppingProviderId(),
    passcodeRequired: passcodeRequired(),
  });
}
