# Zeroly

Search the free tiers of AI tools and APIs. Built with Next.js and Supabase.

## Run it locally

```bash
npm install
cp .env.example .env.local   # on Windows: copy .env.example .env.local
npm run dev
```

Open http://localhost:3000

## Deploy

Import the repo on Vercel and add the two variables from `.env.example`
(`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`) under Settings, Environment Variables.

## Data

Tools live in the `tools` table in Supabase. Only mark a tool `verified = true`
after you have checked its pricing page, and set `last_verified` to that date.

## Admin assistant

Open `/admin` on your site. It needs four server-side environment variables (set them on Vercel, or in `.env.local` to try it locally):
`ADMIN_PASSWORD`, `ADMIN_SECRET` (a long random string), `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY`.

Pick a tool, the assistant reads its pricing page and suggests the plans, and nothing goes live until you approve it.

## Logos

Product logos in `public/logos` come from the open-source Simple Icons set (CC0). The brands themselves belong to their owners.
Anything else uses the tool's own website icon, or a logo you upload in `/admin` (Logo tab).

## API prices

`/models` shows model prices from OpenRouter's public Models API. `scripts/sync-model-prices.mjs` refreshes them daily from the same
GitHub workflow as the plan checker, and the admin page has a "Refresh now" button.

## Logo

`components/Logo.js` and `app/icon.svg` are placeholders. Replace both with your own artwork.
