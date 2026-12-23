# FitCheck Studio

*Your closet, tried on.*

**An AI stylist and smart closet built on the Clothsy AI virtual try-on API.**
HackTheFashion Global'26 · Styling & Wardrobe track.

One closet powers six modules. Five of them end with "see it on me", a layered Clothsy try-on on the user's own photo:

| Module | What it does | Try-on moment |
| --- | --- | --- |
| **My Wardrobe** | AI auto-tagging on upload (editable), outfit versatility, cost per wear, **"Should I buy this?"** compatibility score | Try a product with your own pieces before buying |
| **Pinterest to Reality** | Outfit breakdown, recreate from your closet with match scores, shopping list, Aesthetic Translator, Make It Mine | Try the recreated outfit |
| **Colour Intelligence** | Palette suggestion from a photo (with lighting check) or manual pick, closet colour map and gaps, compatibility, alternatives, palette visualiser, palette-aware planner | Planner and recreations use your palette |
| **Trend Radar** | 26 curated trends with stage and longevity (editorial estimates), personalised ranking, in-app alerts | Wear a trend with pieces you own |
| **Complete the Look** | AI suggests 3–4 pieces that would finish an outfit you own; each is sourced in your saved sizes and fit preference, second-hand (Depop, Vinted) or new (ASOS, Aelfric Eden) | None: a suggestion has no garment photo to try on until you upload one in Conscious Finds |
| **Conscious Finds** | Second-hand search links (eBay, Vinted, Depop, Oxfam, Etsy vintage), thrift compatibility, sustainability estimate with full working | Try the thrifted find on |

The **Event Stylist** (`/events`) dresses you for a specific life event: about 55 events in 8 categories (Christmas dinner, New Year's Eve, a baptism, weddings, funerals, job interviews, galas, festivals and more), with venue and time of day. It reads the dress code from the invite, or infers one, and explains why. It applies event rules (no white at weddings, modest cover at religious venues, muted plain colours at funerals, flats on grass and sand) and builds outfits from your closet. If nothing fits, it says sorry and lists exactly the missing pieces, each with new and second-hand search links. Events can be saved with a date, so you can plan ahead (`lib/events.ts`, tested in `tests/events.test.ts`).

The **Stylist** (daily outfit planner and Occasion Switcher) and **Insights** (utilisation, forgotten pieces with a "bring it back" outfit, cost per wear, lookbook) tie it together.

![Should I buy this?](docs/screenshots/02-should-i-buy.jpg)

---

## Personal colour consultation (`/colour/consultation`)

The report is a ten-page animated atelier, including **Will this suit me?** (photograph a garment and get a verdict before buying, then try it on), an **Outfit Studio** and a 12-piece **Capsule** that shows what you already own. These run on the device.

A guided, 12-season colour consultation: consent, portrait, report, virtual draping, palette with HEX codes, jewellery, make-up, outfits, closet matches, second-hand gap searches and a Clothsy try-on in a chosen shade. Original storybook scenery and a swatch-card page turn; music and two button chimes are synthesised in the browser and can be muted.

- **AI describes, code decides.** `POST /api/ai/consultation` asks Google Gemini (`GEMINI_API_KEY`, optional `GEMINI_MODEL`) only for observations. `lib/consultation/classify.ts` picks the season, reports confidence and the runner-up, and declines to name one when evidence is weak.
- **No mock results.** Without a key, or if the call fails, the user is told why.
- **Privacy.** Explicit 18+ and AI-processing consent before upload (also enforced server-side). This app does not store the photo; only colour observations are kept on the device.
- **Before a public launch.** Under Google's [Gemini API terms](https://ai.google.dev/gemini-api/terms), unpaid-tier content may be used to improve Google's products and be read by human reviewers, and apps offered to users in the EEA, Switzerland or the UK must use paid services. Enable billing on the key's Google Cloud project.
- **Limits.** Palettes and season profiles are editorial styling choices, not validated science.

## Quick start

```bash
npm install
cp .env.example .env.local   # then paste your keys (all optional)
npm run dev                  # http://localhost:3000
```

With no keys at all the whole app runs in **mock mode**: a sample closet (drawn by `scripts/draw_samples.py`), sample inspiration boards and products, deterministic mock AI, and mock try-ons that cost nothing. The header shows `Try-on: mock/live` and `AI: mock/live`.

### Where the keys go

Everything you need to enter is a blank line in [`.env.example`](.env.example). Copy it to `.env.local` and paste each value after the `=`:

| Variable | What it's for | If left blank |
| --- | --- | --- |
| `CLOTHSY_API_KEY` | Virtual try-on (Clothsy dashboard, `clothsy_live_…`) | Mock try-ons, no credits |
| `ANTHROPIC_API_KEY` | Outfit breakdown, auto-tagging, colour analysis, aesthetic translation, trend tips | Deterministic mocks |
| `ANTHROPIC_MODEL` | Claude model override | `claude-opus-5-5` |
| `DEMO_PASSCODE` | Passcode gate in front of every paid call | No gate (local only) |
| `RATE_LIMIT_PER_HOUR` | Paid requests per IP per hour, per feature | 30 |
| `SHOPPING_PROVIDER` | `links` (default) or `ebay` | `links` |
| `EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET`, `EBAY_MARKETPLACE_ID` | Optional official eBay Browse API for real listings and prices | Search links, "compare on site" |

`.env.local` is git-ignored. Keys are read only in server code (`lib/server/*`) and never reach the browser.

### Checks

```bash
npm test            # Vitest: 93 tests
npx tsc --noEmit    # strict TypeScript
npm run build       # production build
```

### Deploy to Vercel

1. Push the repo to GitHub and import it at vercel.com → **Add New → Project** (framework: Next.js, no settings to change).
2. In **Settings → Environment Variables**, add the same names as `.env.example`. Set `DEMO_PASSCODE` for a public link.
3. Deploy. Try-on and AI routes set `maxDuration = 60`.

Vercel limits request bodies to 4.5 MB. The browser resizes every photo to at most 1600 px JPEG before sending, which keeps typical requests well under that.

---

## How Clothsy AI is used

All calls happen server-side through the official `clothsy-ai` SDK (`lib/server/clothsy.ts`, `app/api/tryon/*`).

| SDK call | Where | Why |
| --- | --- | --- |
| `images.upload(bytes)` | `POST /api/tryon` | Upload the user's photo (first layer) and each garment. Free; the person's image ID is reused for 23 h so it's uploaded once. |
| `tryons.create({ person, garment, consent: true })` | `POST /api/tryon` | One try-on per garment. `consent: true` is enforced by the route's schema (`z.literal(true)`) and the UI's consent checkbox. |
| `tryons.retrieve(id)` | `POST /api/tryon` (previous layer), `GET /api/tryon/[id]` (polling) | **Layering:** for layer *k*, the server retrieves layer *k-1* by its try-on ID and uses its `resultUrl` as the person. The browser never supplies a URL. |
| `account.credits()` | `GET /api/credits` | Shown next to the credit cost before every try-on. |

**Credit discipline (we have 100):**
- The cost (one credit per uncached layer) is shown before the button is pressed.
- Each step is cached on the device by person + garment prefix (`lib/tryon.ts`, 23 h TTL, under Clothsy's 24 h result expiry). Re-running an outfit, or adding a coat to a cached outfit, only pays for new layers.
- Only tops, bottoms, dresses and outerwear are sent; shoes and accessories are skipped (and the UI says so).
- Failed try-ons are refunded by Clothsy; finished layers stay cached, so a retry continues where it stopped.
- The SDK's idempotency keys stop retried requests from being charged twice.

**Safety:** consent checkbox (adult, own photo, agreement to processing), `consent: true` enforced server-side, "AI-generated" label on every result, passcode gate, per-IP rate limits, JPEG/PNG magic-byte and 4 MB checks (`lib/server/guard.ts`). Inspiration images are never used as try-on subjects: the inspiration route only returns a clothing breakdown, and the try-on always uses the user's own saved photo.

## How the Anthropic API is used

`lib/server/ai.ts` calls Claude with structured outputs (`messages.parse` + zod schemas via `zodOutputFormat`) for five tasks: garment auto-tagging, inspiration breakdown, colour analysis, aesthetic translation / Make It Mine, and trend explanations. Every result is normalised (hex codes, enums, clamped numbers) and every function falls back to a deterministic mock in `lib/mocks.ts` when there's no key, the call fails, or the model declines. The UI labels each result "AI analysis" or "Mock analysis". The system prompt tells the model to describe clothes only and never comment on a person's identity, face or body.

AI describes; it doesn't decide. **Scoring stays deterministic and tested**: outfit validity and scores (`lib/stylist.ts`), compatibility and versatility (`lib/compatibility.ts`), closet matching (`lib/matching.ts`), colour and palette maths (`lib/colors.ts`), trend ranking (`lib/trends.ts`) and sustainability (`lib/sustainability.ts`).

## Data and honesty rules

- **Trends** come from a curated `data/trends.json` (26 trends, `updatedAt`, publication sources) behind a `TrendProvider` interface, so a live source can be swapped in later. Stage and longevity are labelled editorial estimates; no statistics are invented. The sources are publications to read for each trend (trend sections of Vogue, Harper's Bazaar and the Lyst Index, plus Pantone's Colour of the Year pages), not citations of specific articles.
- **Shopping**: a `ShoppingProvider` interface (`lib/shopping.ts`, `lib/server/shopping.ts`). Default: search deep links only, so no products, prices or stock are ever invented. Optional: the official eBay Browse API, whose real prices are shown with the listing. Listing photos aren't fetched or used as try-on garments; users upload the photo themselves. No site is scraped.
- **Sustainability** estimates use two cited anchors (WWF cotton T-shirt water; Levi's 2015 jeans LCA for water and CO₂e) scaled by stated typical weights, with an adjustable displacement rate. The "How we calculated this" panel shows the full working.
- **Colour analysis** is framed as a suggestion, with an on-device lighting check, a confidence value and a limitations note. Users can always pick or override the palette.

## Architecture

```
app/                    Next.js 15 App Router pages + API routes
  api/tryon, api/tryon/[id], api/credits      Clothsy (server only)
  api/ai/{tag,breakdown,colour,translate,trend}  Anthropic (server only)
  api/shopping, api/status, api/passcode
components/             Store (IndexedDB state), TryOnPanel, RecreatePanel, ShopLinks, SustainabilityPanel, …
lib/                    Pure, tested logic: stylist, colors, compatibility, matching, occasion, trends, sustainability, shopping, tryon, migrate, mocks
lib/server/             guard (passcode, rate limit, image checks), clothsy, ai, shopping (eBay)
data/                   trends.json, palettes, sample closet + sample breakdowns
scripts/draw_samples.py Draws every sample image (original art, no people)
tests/                  Vitest suites
```

**Storage:** everything personal lives in the browser's IndexedDB (`idb-keyval`): closet, own photo, palette, lookbook, inspiration thumbnails, try-on step cache. There's a `schemaVersion` key, and `lib/migrate.ts` upgrades v1 closets (name/category/colour only) to v2 (pattern, styles, occasions, warmth, tag source) without losing data. The migration is idempotent and tested.

## Accessibility

Labelled controls, visible focus rings, a skip link, `aria-pressed` toggles, `aria-live` try-on progress, meters with values, reduced-motion support, mobile navigation, and clear empty, loading and error states with retry.

## Credits

- 3D body: the [MakeHuman](https://github.com/makehumancommunity/makehuman) base mesh, released under CC0 1.0 (see `public/models/LICENSE.txt`).
