# CS2 Squad Stats

Group stats for our CS2 squad, built from our real FACEIT matches.

**Live demo:** https://cs2-squad-stats.netlify.app

Built with Angular 22, Supabase (Postgres + Edge Function) and Netlify.

**Working now:** squad overview, player pages, match scoreboards and syncing from FACEIT.

**Next:** synergy matrix, filters and charts.

Decisions, problems and how I used AI are in [DEVLOG.md](DEVLOG.md).

## Pages

| Address | What it shows |
|---|---|
| `/squad` | Everyone's ELO, level, win rate, K/D, ADR and headshot % |
| `/players/:id` | One player's stats, maps and last 20 matches |
| `/matches/:id` | The full scoreboard, with our players highlighted |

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
| `supabase/migrations` | The database tables and access rules |

## Run it locally

You need Node 24.15 or newer (or 22.22.3+ within version 22).

```
npm install
npm start
```

Open http://localhost:4200. It uses the same database as the live demo.

## Test

```
npm test -- --watch=false
```

## Set up your own copy

1. Create a Supabase project. Put its URL and *publishable* key in
   `src/environments/environment.ts`. Both are safe to commit.
2. Connect this folder to the project. The project ref is the part of the URL before
   `.supabase.co`.
   ```
   npx supabase login
   npx supabase link --project-ref YOUR-PROJECT-REF
   ```
3. Create the tables:
   ```
   npx supabase db push --remote
   ```
4. Create a server-side API key in the FACEIT developer portal. In the Supabase dashboard,
   add it under Edge Functions, Secrets, as `FACEIT_API_KEY`. Never put it in this repo.
5. Deploy the sync function:
   ```
   npx supabase functions deploy faceit-sync --use-api --project-ref YOUR-PROJECT-REF
   ```
6. Import the repo in Netlify. `netlify.toml` already has the build settings and the
   redirect that makes direct links work.

## Known limits

- There is no login, so anyone with the link can add players (up to 10) or start a sync.
- Each sync looks at a player's last 50 matches.
- Players can only be removed in the Supabase table editor.