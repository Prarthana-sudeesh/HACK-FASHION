# Glamsquad · HackTheFashion Global'26

AI stylist and digital closet built on the Clothsy AI virtual try-on API (Styling & Wardrobe track).

- Brief: [docs/BRIEF.md](docs/BRIEF.md)
- Implementation plan: [docs/PLAN.md](docs/PLAN.md)

## API keys

1. Copy the template: `cp .env.example .env.local`
2. Paste your keys after the `=` signs in `.env.local`:
   - `CLOTHSY_API_KEY=` for virtual try-on
   - `ANTHROPIC_API_KEY=` for outfit breakdown, auto-tagging and colour analysis
   - `DEMO_PASSCODE=` to protect a public demo
3. Any key left blank runs that feature in mock mode, so the app still demos.

`.env.local` is git-ignored. Keys are only read on the server and never reach the browser.
On Vercel, add the same variables under Project → Settings → Environment Variables.
