# Plan

> **Status (17 Dec 2026): implemented.** The repo was empty, so option B was taken: the base app
> (closet, planner, layered try-on, lookbook, insights, passcode, rate limit, consent) was built
> first, then all five modules (P0, P1 and P2). See README.md for what shipped and SUBMISSION.md for the demo.
> Small differences from the plan below: inspiration thumbnails and the try-on step cache also live in
> IndexedDB; AI routes are `api/ai/{tag,breakdown,colour,translate,trend}`; "Should I buy this?" is at `/closet/buy`.

## Original plan

> **Blocker found first:** this repository is empty. None of the "existing" FitCheck Studio files
> (`lib/stylist.ts`, `lib/api.ts`, `lib/colors.ts`, `app/api/*`, `app/globals.css`,
> `scripts/draw_samples.py`, `README.md`, `SUBMISSION.md`) are here, and no other repository
> on the account contains them. Two ways forward:
>
> - **A (preferred):** push the existing FitCheck Studio code to `main`, and the plan below applies as written.
> - **B:** rebuild the base app from scratch as Phase 0 (closet, planner, layered try-on, lookbook,
>   insights, passcode, rate limit, consent), then add the modules. Costs roughly one extra phase.

## API keys: where they go

Copy `.env.example` to `.env.local` and fill in the blanks. All keys stay server-side.

| Variable | Used by | If blank |
| --- | --- | --- |
| `CLOTHSY_API_KEY` | `lib/server/clothsy.ts` (try-on, uploads, credits) | mock try-ons, 0 credits used |
| `ANTHROPIC_API_KEY` | `lib/server/ai.ts` (breakdown, tagging, colour, trends) | deterministic mocks |
| `ANTHROPIC_MODEL` | override the Claude model | current default model |
| `DEMO_PASSCODE` | gate on every paid route | no gate (local only) |
| `SHOPPING_PROVIDER`, `EBAY_*` | optional eBay Browse API | search links, no prices |

On Vercel: Project → Settings → Environment Variables, same names.

## File tree changes

```
app/
  page.tsx                    Start here: 3 guided paths (Inspire / Should I buy? / Thrift it)
  closet/page.tsx             upgraded: auto-tag review form, versatility badge, CPW
  closet/buy/page.tsx         "Should I buy this?" compatibility + try-on
  inspire/page.tsx            breakdown → recreate → shopping list → try-on
  colour/page.tsx             palette, colour map, alternatives
  trends/page.tsx             radar, personalised ranking, adaptation
  thrift/page.tsx             search links, compatibility, sustainability panel
  insights/page.tsx           existing, extended
  api/ai/breakdown/route.ts   vision: inspiration → structured outfit
  api/ai/tag/route.ts         vision: garment photo → tags
  api/ai/colour/route.ts      vision: selfie → palette suggestion + lighting check
  api/ai/translate/route.ts   text: outfit → other aesthetic / Make It Mine
  api/ai/trend-explain/route.ts
  api/shopping/route.ts       ShoppingProvider: links | ebay | mock
  api/tryon/*                 existing Clothsy routes (unchanged contract)
components/
  Nav.tsx (grouped: Style · Closet · Discover)  TryOnButton.tsx (shows credit cost, cache hits)
  MatchCard.tsx  PaletteSwatch.tsx  ColourMap.tsx  TrendCard.tsx  SustainabilityPanel.tsx
lib/
  types.ts                    Garment, Palette, Trend, InspirationBreakdown, ...
  compatibility.ts            purchase score, outfits unlocked, duplicates, versatility
  matching.ts                 inspiration piece → closet items with score
  occasion.ts                 Occasion Switcher
  colors.ts                   + palette compatibility, alternatives, gaps
  trends.ts                   TrendProvider interface + JSON provider + ranking
  sustainability.ts           water / CO2e maths with cited constants
  shopping.ts                 ShoppingProvider interface + link builder
  db.ts                       idb-keyval schema + migrations
  server/ai.ts                Anthropic client, zod schemas, mock fallbacks
  server/guard.ts             passcode + rate limit + size/type checks (shared)
  server/shopping/ebay.ts     optional
data/
  trends.json  sustainability.json  mocks/*.json
scripts/draw_samples.py       extended sample closet (original drawings)
tests/*.test.ts
```

## Data model and IndexedDB migration

- `Garment` gains optional fields: `pattern`, `styles[]`, `occasions[]`, `warmth (1-5)`,
  `price?`, `wears`, `lastWorn?`, `tagSource: 'ai' | 'manual' | 'legacy'`.
- New keys: `profile` (style prefs, palette, palette source `ai | manual`), `inspirations`
  (breakdown JSON + a local-only thumbnail), `alerts` (seen trend IDs), `wishlist`.
- `schemaVersion` key. On load, `migrate()` runs v1 → v2: fills new fields with defaults,
  infers `styles/occasions` from existing category, sets `tagSource: 'legacy'`. Idempotent,
  covered by a test. Nothing is deleted.

## Order of work

1. **P0a** Shared server guard, `lib/server/ai.ts` with mocks, auto-tagging, migration.
2. **P0b** Compatibility score, versatility, occasion switcher, "Should I buy this?" + try-on.
3. **P0c** Inspire: breakdown, closet matching, shopping list, recreate → layered try-on.
4. **P1** Colour (palette, map, compatibility, planner factor) + Thrift (links, sustainability).
5. **P2** Trends (curated JSON, ranking, adaptation + try-on), Aesthetic Translator, Make It Mine.
6. Docs: README, SUBMISSION (track fit, screenshots, 2:30 script), `.env.example`.

Each phase ends with `npm run build`, `npm test`, `npx tsc --noEmit`.

## Dependencies

New: `@anthropic-ai/sdk`, `zod`. No other paid services. eBay Browse API is optional and only
added if you confirm.
