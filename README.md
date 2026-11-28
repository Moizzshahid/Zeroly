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
