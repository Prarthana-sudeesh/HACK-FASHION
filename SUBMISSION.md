# FitCheck Studio: HackTheFashion Global'26 submission

**Track:** Styling & Wardrobe
**Built on:** Clothsy AI virtual try-on API (`clothsy-ai` SDK), with Claude for vision and text analysis
**Stack:** Next.js 15, React 19, TypeScript (strict), IndexedDB, Vitest

## One-line pitch

*Your closet, tried on.* FitCheck Studio answers the three questions people ask in front of their wardrobe: *"How do I get that look?"*, *"Should I buy this?"* and *"Can I find it second-hand?"*. Each answer comes from your own closet and ends with you wearing it, through Clothsy try-on.

## Description

FitCheck Studio is a styling app built around one digital closet. You add a photo and AI tags it (category, colour, pattern, style, occasion and warmth, all editable). From there:

- **Pinterest to Reality** breaks down an inspiration screenshot, matches each piece to the closest item you own with a match score, lists what's missing (with budget and second-hand searches), and lets you try the recreated outfit on yourself. The Aesthetic Translator re-expresses the look as minimalist, Y2K, old money, streetwear and more. Make It Mine adapts it to your style and palette.
- **Should I buy this?** scores a product photo against your wardrobe: how many new outfits it unlocks, which pieces it pairs with, near-duplicates you already own, and the expected cost per wear. You can try it on with your own pieces before you pay.
- **Conscious Finds** turns any piece into targeted Vinted, Depop, eBay, Oxfam and Etsy-vintage searches, reuses the compatibility score for thrifted finds, and estimates the water and CO₂e saved, with a "how we calculated this" panel citing its sources.
- **Colour Intelligence** suggests a seasonal palette from a well-lit photo (with a lighting check and honest limits) or lets you pick one. It maps your closet's colours and gaps, scores any garment's colour against the rest of the closet, and feeds your palette into the outfit planner.
- **Trend Radar** ranks 26 curated trends by fit with your closet and style, and shows how to wear each one with what you own.

**Why it fits Styling & Wardrobe:** every module is about styling what you own, or buying only what works with it. The closet is the single source of truth, and the deterministic stylist (occasion, weather, colour harmony, freshness, palette) scores every outfit with a reason. Clothsy try-on is the payoff of each flow: you see the styled result on yourself, not on a model. Trends, colour and thrift aren't separate products: they're lenses that send you back to your wardrobe and into a try-on.

**Built for real use, not a wrapper:**
- Layered try-on: one Clothsy call per garment, with each result becoming the next person image. The server resolves the previous layer from its try-on ID, never from a browser URL.
- Credit-aware: the cost is shown before every try-on, layers are cached for 23 h, and shoes and accessories are skipped.
- Safe: consent checkbox plus `consent: true` enforced server-side, AI-generated labels, a passcode gate, per-IP rate limits, image type and size checks, and keys kept on the server only.
- Honest data: no scraping, no invented prices or statistics, trend stages labelled as editorial estimates, sustainability maths with cited sources.
- Works with no keys: a full mock mode with an original drawn sample closet, so judges can click through everything.
- 59 Vitest tests over the scoring core.

## Screenshots

Captured in mock mode (`docs/screenshots/`). Retake 03 with a live `CLOTHSY_API_KEY` and your own photo for the final submission.

1. `01-start-here.jpg`: Start here, with three guided flows and a setup checklist
2. `02-should-i-buy.jpg`: compatibility score, pairs-with, cost per wear
3. `03-buy-tryon-mock.jpg`: try before you buy (replace with a live AI-generated result)
4. `04-inspire-recreate.jpg`: outfit breakdown and recreate with my closet
5. `05-aesthetic-translator.jpg`: the same look translated into another aesthetic
6. `06-colour.jpg`: palette, closet colour map, palette visualiser
7. `07-stylist-occasion-switcher.jpg`: explained outfit scores and the Occasion Switcher
8. `08-trend-radar.jpg`: personalised trends, alerts, trend adaptation
9. `09-thrift-sustainability.jpg`: second-hand links, thrift compatibility, "how we calculated this"
10. `10-closet.jpg`: closet with versatility, colour compatibility, cost per wear
11. `11-insights.jpg`: utilisation, forgotten pieces, cost per wear, lookbook
12. `12-mobile.jpg`: mobile navigation

## Demo video script (2:30)

Record with live keys, your own photo already saved (consent ticked), and the sample closet loaded. Pre-run each try-on once so the takes use cached layers (0 credits) and load instantly. Total live spend while rehearsing: about 8–10 credits.

**0:00–0:15 · Hook (Start here page)**
"Most of us own clothes we never wear, and buy things that don't go with anything. FitCheck Studio styles what you already own and shows it on you before you spend a penny." Point to the three flows.

**0:15–1:05 · Flow 1: inspiration → my closet → try-on (Inspire)**
- Upload a saved inspiration screenshot. "Claude breaks the outfit down: camel coat, cream knit, straight jeans, dark boots."
- Scroll to *Recreate with my closet*. "It matched each piece to something I own: 95% of this look is already in my wardrobe. The boots are an 81% match, and it tells me why."
- Press **Try it on**. "Clothsy renders it one layer at a time: jeans, then knit, then coat. Each layer is a separate try-on and the result becomes the next layer. It tells me the credit cost first."
- Show the AI-generated result. Quick flick: Aesthetic Translator → "streetwear", re-matched from the closet.

**1:05–1:50 · Flow 2: "Should I buy this?" (Closet → Should I buy this?)**
- Upload a product photo of a rust cardigan. "Auto-tagged, and I can fix anything."
- "84 out of 100. It unlocks 76 new outfits, more than my average jacket, pairs with 16 things I own, and at 4 wears a month it costs 81p a wear."
- Switch to the white trainers sample: "14 out of 100. It warns me I already own almost the same pair, 99% similar. Skip."
- Back to the cardigan: pick Outfit 1 → **Try it on**. "I see it on me with my own slip dress before I buy."

**1:50–2:20 · Flow 3: the thrifted version (Find it second-hand instead)**
- Click *Find it second-hand instead*. "Targeted searches on Vinted, Depop, eBay, Oxfam and Etsy vintage, with no scraping and no made-up prices."
- "The same compatibility score tells me a thrifted one still fits my closet."
- Open *How we calculated this*: "Buying a jacket second-hand saves up to an estimated 13,500 litres of water and 56 kg of CO₂e. Here's exactly how we get there, from WWF and Levi's lifecycle data, and I can lower the displacement assumption."

**2:20–2:30 · Close**
"Your palette and trends feed the same closet. Everything scores with a reason, and every flow ends with you, wearing it. That's FitCheck Studio."

## Credits and data

- Sample images: original drawings from `scripts/draw_samples.py` (no photos, no people).
- Trend list: editorial curation; sources are listed per trend in the app.
- Sustainability anchors: WWF, "The impact of a cotton T-shirt" (2013); Levi Strauss & Co., "The Life Cycle of a Jean" (2015).
