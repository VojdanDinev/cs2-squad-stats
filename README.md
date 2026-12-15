# CS2 Squad Stats

Group stats for our CS2 squad, built from our real FACEIT matches.
Angular 22, Supabase (Postgres + Edge Function), Netlify.

## Setup

You need Node 24.15 or newer (or 22.22.3+). Run everything in this folder.

1. **Install:** `npm install`
2. **Frontend config:** put your Supabase project URL and *publishable* key in
   `src/environments/environment.ts`. Both are safe to commit.
3. **Connect Supabase:**
   ```
   npx supabase login
   npx supabase link --project-ref YOUR-PROJECT-REF
   ```
   The project ref is the part before `.supabase.co` in the project URL.
4. **Create the tables:** `npx supabase db push`
5. **Add the FACEIT key:** in the Supabase dashboard, open Edge Functions, then Secrets,
   and add `FACEIT_API_KEY`. Never put it in this repo.
6. **Deploy the sync function:** `npx supabase functions deploy faceit-sync --use-api`
7. **Run it:** `npm start`, open http://localhost:4200 and add your nickname.

## Deploy

Push to GitHub and import the repo in Netlify. `netlify.toml` already has the build
settings and the SPA fallback. Then open a `/players/...` link and refresh it.

## Test

`npm test -- --watch=false`

## How it works

1. The browser asks the `faceit-sync` Edge Function to add or sync a player.
2. The function calls FACEIT with the secret key and saves new matches in Postgres.
3. The browser reads Postgres directly. Row Level Security lets it read but not write.

| Where | What |
|---|---|
| `src/app/core/squad-store.ts` | Shared state: private signals, read-only views, `computed` |
| `src/app/core/squad-api.ts` | All calls to Supabase |
| `src/app/core/stats.ts` | K/D, ADR and win rate as plain, tested functions |
| `src/app/pages` | One lazy-loaded component per route |
| `src/app/shared` | Reusable components and the map name pipe |
| `supabase/functions/faceit-sync` | The sync, and `parse.ts` for FACEIT's data format |

## Known limits

- There's no login, so anyone with the link can add players (up to 10) or start a sync.
- Each sync looks at a player's last 50 matches.
- Remove a player in the Supabase table editor.
