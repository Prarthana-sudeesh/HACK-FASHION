# Brief: extend Glamsquad for HackTheFashion Global'26

> The app has since been renamed **FitCheck Studio**. This file keeps the original brief as written.

Stack: Next.js 15, React 19, TypeScript, Clothsy AI SDK (`clothsy-ai`), IndexedDB via `idb-keyval`, Vitest.

## Context

- Hackathon: HackTheFashion Global'26 (online). Deadline: **31 December 2026**. Track: **Styling & Wardrobe**.
- Judges want a working, complete experience that a first-time user understands in seconds, built on the Clothsy AI try-on API. A thin wrapper won't do. Judges may not watch more than 3 minutes of the demo, so depth on a few flows beats shallow coverage of many.
- We have **100 try-on credits** in total. Treat every try-on as expensive.

## What already works (keep it working)

- A closet with colour auto-detection, and an outfit planner that scores occasion, weather, colour harmony and freshness and explains each pick.
- Layered try-on: each garment is one Clothsy try-on, and its result becomes the next person image. The server resolves the previous result from the try-on ID, never from a browser-supplied URL.
- Step caching, a lookbook, insights (utilisation, forgotten pieces, cost per wear), mock mode when there is no key, a `DEMO_PASSCODE` gate and a per-IP rate limit.
- A consent checkbox (adult subject, agreement to processing), the `consent: true` flag enforced server-side, and "AI-generated" labels on results.

## Clothsy API facts

- Only call the API server-side, through the SDK. The key (`CLOTHSY_API_KEY`) must never reach the browser.
- Images are JPEG/PNG and at most 4 MB. `images.upload` is free and its IDs last 24 h. `tryons.create` takes `person` and `garment`, each either `{ imageId }` or `{ url }`, and URLs must be public https.
- Poll with `tryons.retrieve`. Result URLs expire after 24 h. Failed try-ons are refunded. `account.credits` returns the balance.
- Only run try-ons on photos of consenting adults. Never on minors, and never on people in inspiration or social-media images.

## The task

Add the five modules below as a coherent product: one app and one closet, where each module feeds the others. Every module must end in a Clothsy try-on moment where it makes sense ("see it on me").

### 1. Pinterest to Reality: AI Fashion Inspiration

Users upload an inspiration screenshot. AI analyses it and helps recreate the outfit.

- **AI Outfit Breakdown**: garments, colours, patterns, silhouettes, accessories, overall aesthetic.
- **Recreate with My Closet**: match each detected piece to the closest owned items (category, colour, style) with a match score, then try the recreated outfit on with the layered try-on.
- **Budget Recreation**: cheaper alternatives (descriptions plus search links).
- **Aesthetic Translator**: re-express the outfit in another aesthetic (minimalist, Y2K, old money, streetwear), keeping the core appeal.
- **Make It Mine**: adapt to the user's saved style preferences and colour palette (module 2).
- **Inspiration to Shopping List**: the pieces the user is missing.

Rules: users upload images themselves (no scraping Pinterest or any social site). Never use the person in the inspiration image as a try-on subject; never store or redisplay inspiration images beyond the user's own device.

### 2. Colour Intelligence

- **Personal Colour Analysis** from a well-lit photo (same consent rules); framed as a suggestion, with a lighting check and a note on limitations. User can override or pick a palette themselves.
- **Colour-Smart Shopping**: highlight palette colours in suggestions and shopping lists.
- **Colour Compatibility**: score a garment's colour against the rest of the closet (extend `lib/colors.ts`).
- **Palette Visualiser**: complementary combinations, ideally as outfits from the user's closet.
- **Colour Alternatives**: shades that keep the look but suit the palette better.
- **Closet Colour Map**: dominant wardrobe colours and gaps.
- Feed the palette into the planner's scoring as an optional factor.

### 3. Trend Radar

- Emerging, popular and declining trends, each with a lifecycle stage (emerging, rising, mainstream, fading) and longevity (microtrend or lasting).
- **Personalised Trend Discovery**: rank by fit with closet and preferences.
- **Trend Adaptation**: wear a trend with owned pieces, plus a try-on.
- **Trend Alerts**: in-app notifications only.
- Data: curated `data/trends.json` (20–30 trends: name, description, stage, longevity, key garments, colours, aesthetic, `sources: [{title, url}]`, `updatedAt`). Show sources and "last updated". `TrendProvider` interface for a future live source. No fabricated statistics; stage/longevity labelled as editorial estimates.

### 4. My Wardrobe (upgrade the existing closet)

- **AI auto-tagging** on upload: category, colour, pattern, style/aesthetic, occasion, warmth — all editable before saving.
- **Wardrobe Compatibility Score** for a potential purchase (product photo): new outfits unlocked, owned pieces it pairs with, duplicates. Try-on with own pieces before buying. **Key demo moment.**
- **Outfit Versatility**: number of valid outfits each garment appears in.
- **Occasion Switcher**: restyle an outfit for university, work, party or casual.
- Improve Forgotten Clothes Finder and Cost Per Wear; estimate CPW for a new purchase from expected wears.

### 5. Conscious Finds: Thrift Discovery

- Targeted second-hand search queries and deep links (eBay, Vinted, Depop, Oxfam Online, Etsy vintage) for a garment, inspiration outfit or shopping-list item. No scraping; no prices that weren't fetched from an official API.
- Official API (e.g. eBay Browse) behind a `ShoppingProvider` interface with env key and mock fallback.
- **Thrift Compatibility**: reuse the Wardrobe Compatibility Score.
- **Price Comparison**: real fetched prices only, else "compare on site" links.
- **Sustainability Insights**: savings estimates with transparent, cited assumptions (water, CO₂e per garment type from a named source), "how we calculated this" panel, labelled as estimates.

## Shopping data (modules 1, 2, 4, 5)

- One `ShoppingProvider`: search links by default, optional official API, mock mode.
- Never invent products, prices or stock. Product images from a real API are try-on garments only if the API's terms allow; otherwise try-on uses user-uploaded photos.

## AI (vision and text)

- Server-side Anthropic API (`@anthropic-ai/sdk`, `ANTHROPIC_API_KEY`, current Claude model) behind `lib/server/ai.ts`.
- Structured JSON output validated with zod; deterministic mock fallback per route when there is no key.
- AI for outfit breakdown, auto-tagging, aesthetic translation, colour analysis, trend explanations. Deterministic stylist stays the scoring core.
- Same safety rules as Clothsy routes: passcode, rate limit, size checks, no keys in the client.

## Priorities (time-boxed)

1. **P0**: Wardrobe upgrades (auto-tagging, Compatibility Score + try-on, versatility, occasion switcher) + Pinterest to Reality (breakdown, recreate, shopping list, try-on).
2. **P1**: Colour Intelligence (palette, colour map, palette-aware scoring) + Conscious Finds (links, thrift compatibility, sustainability).
3. **P2**: Trend Radar (curated data, ranking, adaptation + try-on), Aesthetic Translator / Make It Mine.

## UX

- Keep the visual language (`app/globals.css`).
- Nav: Stylist · Closet · Inspire · Colour · Trends · Thrift · Insights, grouped; consider a "Start here" path.
- Show credit cost before any try-on; reuse cached steps.
- Mobile-friendly, accessible, clear empty/loading/error states.
- Extend the sample closet (original drawn images via `scripts/draw_samples.py`) and add mock data per module so the app demos with no keys.

## Engineering

- Strict TypeScript, no `any`. Vitest tests for: compatibility & versatility scoring, closet matching, palette compatibility, trend ranking, sustainability maths.
- `npm run build`, `npm test`, `npx tsc --noEmit` green after each phase.
- Update `.env.example`, `README.md`, `SUBMISSION.md` (track fit, screenshots list, 2:30 demo script on the 3 strongest flows).

## How to work

1. Short plan first (file tree, data model + IndexedDB migrations, API routes, order of work). Wait for OK.
2. Implement phase by phase; build, test, typecheck after each; summarise.
3. Ask before adding any paid service or dependency needing a new API key beyond `ANTHROPIC_API_KEY` and an optional shopping API.
