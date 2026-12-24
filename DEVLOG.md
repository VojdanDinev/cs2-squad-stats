# Devlog

# First version

**What works now**

- Squad page with ELO, level, win rate, K/D, ADR and headshot % for each player.
- Player page with stats per map and the last 20 matches.
- Match page with the full scoreboard and our players highlighted.
- Adding a player by FACEIT nickname and syncing their last 50 matches.
- Loading, empty, error and not-found messages.
- The app is live on Netlify and deploys again on every push to main.

**How I used AI**

**How I used AI**

- **I used [Claude] as a coding assistant.** It helped with the Angular pages, the Supabase
  Edge Function and the tests.
- **Planning before code.** I talked through the database structure and the sync with it first,
  then built the app one part at a time.
- **The decisions were mine.** I used it to compare options, such as signals or NgRx, and
  chose what fit a small app.
- **Fixing errors.** I gave it the error messages from the setup, such as the Supabase login
  and `db push` problems, and tried the fixes it suggested.
- **Checking its work.** I read the code before committing it, ran the tests and compared the
  stats in the app with the ones on FACEIT.


**Decisions**

- **The FACEIT key stays on the server.** Anyone can read the code of an Angular app in the
  browser, so a Supabase Edge Function calls FACEIT and keeps the key as a secret.
- **No duplicate matches.** If five of us play together, the same match is in five histories.
  The FACEIT match ID is the primary key, so each match is stored once.
- **Changed from the proposal: how the sync finds new matches.** I planned to ask only for
  matches newer than the last one. Now the sync looks at the last 50 matches and downloads
  the ones that are missing. If a sync stops halfway, the next one fills the gaps.
- **K/D is total kills divided by total deaths.** An average of each match's K/D would give
  a short, bad game as much weight as a long one.
- **ADR is weighted by rounds.** Matches where FACEIT has no ADR are left out, not counted as 0.
- **Every sync saves the current ELO.** FACEIT doesn't give ELO per match, so this will be
  the data for the ELO chart.
- **Signals in services, no NgRx.** The state is only players, matches and sync progress.

**Problems during setup**

- The Supabase login gave a 404 error with my first code. Logging in again with a new code
  worked.
- `supabase db push` tried to connect to a database on my laptop. It needed `--remote` to use
  the online project.
- I added a wrong player and the app has no delete button, so players have to be deleted in
  the Supabase table editor.

**Known limits**

- There is no login, so anyone with the link can add players (up to 10).
- Stats cover only the matches saved in the app, not a player's whole FACEIT history.

**Next**

- Synergy matrix: the win rate of every pair, with the number of games.
- Filters for date, map and how many of us played.
- Charts for K/D, ADR, win rate and ELO.
- More tests. Right now they cover the stats, duplicates and reading FACEIT's data.

## 22 December 2026: Synergy matrix

**What's new**

- A `/synergy` page with a matrix of every pair in the squad. Each cell shows the pair's
  win rate and how many games they played together on the same team.
- Cells are green above 50% and red below. Pairs with fewer than 5 games together are faded,
  because a few games are mostly luck.
- A Squad | Synergy menu at the top of every page.
- One new test, so there are now 9.

**How it works**

1. Group all saved match rows by match.
2. In each match, take every pair of squad players who were on the same team. Players on
   opposite teams are skipped, because that says nothing about playing together.
3. For each pair, count the games and the wins.

The two player ids are sorted before they're used as the key, so "Vokle + friend" and
"friend + Vokle" are counted as one pair. The page uses the same sorting to find each cell.
The store has a `synergy` computed signal, so the matrix updates by itself after a sync.

**How I used AI**

I wrote the `pairSynergy` function and its test myself. Claude explained the approach,
suggested sorting the ids and pointed out my errors. Claude also explained how `computed`
works for the store line. The synergy page came from me and prats from Claude .

**Decisions**

- I count only games where both players were on the same team.
- For now I fade small samples instead of using the formula from my proposal,
  (wins + k × squad win rate) / (games + k). I want to see our real numbers first.

**Next**

- Click a pair to see the matches they played together.
- Filters for date, map and how many of us played.
- Charts.

## 23 December 2026: Small-sample correction and filters

**Feedback**

My professor gave me 45 points so far and asked for the small-sample correction, filters and
charts. There was no change request.

**Small-sample correction**

- A plain win rate is misleading for pairs with few games. Now the matrix shows an adjusted
  rate: (wins + k × squad win rate) / (games + k), with k = 10. The squad win rate is all
  pairs' wins divided by all their games.
- Example from our data: Filjano2K + micooluja lost all 4 games together. Raw that's 0%,
  adjusted it's 33%. Filjano2K + RAMIZsoBMW have 29 games, so they only move from 31% to 35%.
  Pairs with 40 or more games barely change.
- **Decision:** I kept the adjusted rate as the main number and the colour, and show the raw
  rate and the number of games under it, so both are visible. Pairs with fewer than 5 games
  are still faded.

**Filters**

- Filters for date, map and how many of us played. They're on the squad, player and synergy
  pages, and they stay set when you switch pages.
- `filterRows` is a plain function with tests. The store keeps the chosen filters in a
  private signal and changes them with `setFilters`, which makes a new object instead of
  changing the old one. `rowsByPlayer` and `synergy` use the filtered rows, so every page
  updates by itself.
- The map list always uses all matches, so a map doesn't disappear from the dropdown when
  another filter is set.

**How I used AI**

I wrote `adjustedWinRate`, the squad win rate, `filterRows`, `setFilters` and their tests,
with Claude explaining each step and checking my code. Claude rewrote my `filterRows` test
to check which matches are left instead of only how many. Claude wrote the filter bar
component.

**Problems**

- After my change, the synergy matrix showed the same value in several columns. The cell
  had been pasted 4 times, so each pair made 4 cells and pushed the columns out of place.
- `this.filters` couldn't be updated because it's the read-only view. Inside the store I
  have to change `this._filters`.
- Copilot showed suggested code that looked typed but wasn't, so Angular said
  `app-filter-bar` was unknown. I now accept or type suggestions on purpose.

**Known limits**

- Dates use UTC, so a match that ends after midnight in Skopje counts as the day before.

**Tests:** 14 passing.

## 23 December 2026 : Charts

Tonight I added charts to the player page, which was the last thing my professor asked for.
There's a new "Over time" section with four charts: K/D per day, ADR per day, win rate per
map, and ELO at each sync. Under every chart there's a "Show as a table" link with the same
numbers, so it also works with a screen reader or the keyboard.

The first three charts change with the filters, so if I pick Mirage I only see my Mirage
games. The ELO chart doesn't, because FACEIT doesn't give ELO per match. The app saves my
ELO every time I sync, so that chart just shows every saved value.

**How it works**

I wrote `summarizeByDay`, which groups a player's matches by day and runs `summarize` on
each day, so the numbers are calculated the same way as on the rest of the site. The charts
use a reusable `ChartCard` component. When a filter changes, its inputs change and an
`effect()` redraws the chart. The ELO history comes from the `elo_snapshots` table through a
`resource`, so it loads again when I open another player.

**Why I did it this way**

I went with Chart.js instead of ECharts because it's smaller and I only needed four simple
charts. At first the lines were curved, but the curves dipped between points to values that
weren't really there, so I switched to straight lines. I also kept K/D and ADR in separate
charts, because they're on completely different scales.

**How I used AI**

I wrote `summarizeByDay` and its test. For the ELO, Claude gave me the `eloHistory` method
with TODOs and I filled them in, but I used the wrong table name (`player_elo_history`
instead of `elo_snapshots`) and Claude caught it. I also wrote the `resource` that loads the
ELO. I first read the id from the route snapshot with the name `playerId`, but the parameter
is called `id`, and a snapshot doesn't update when you switch players, so I changed it to use
the `id` input instead. Claude wrote the `ChartCard` component and the chart code on the
player page.

**What went wrong**

I got an email that I'd used half of my Netlify credits. The free plan gives 300 credits a
month and every deploy costs 15, so I'd already used 10 deploys by pushing after every small
change. Now I commit often but only push about once a day, after testing everything locally.

**Things to keep in mind**

- On a lot of days I only played one or two matches, so the daily lines jump around a lot.
- The ELO chart only starts on 15 December, when I started syncing, and it's flat because I
  haven't played since.
- The map bars don't show how many games each map has. The Maps table above does, and some
  maps show 100% from just a couple of games.

All 15 tests pass.

## 24 December 2026: Finishing the proposal

My professor gave me 66 points and said the project is on track and the DEVLOG is excellent.
The only thing to fix was to remove the finished TODO comments from `stats.ts` and format it,
so I did that first.

**What's new**

- **Best teammates** on every player page. It lists everyone the player has played with on
  the same team, sorted by the adjusted win rate, with the raw rate and the number of games
  next to it.
- **The synergy matrix is clickable.** Clicking a cell, or pressing Enter on it, shows every
  match that pair played together on the same team, with links to the scoreboards. Clicking
  it again or pressing Close hides the list, and the list follows the filters too.
- **The matrix is now its own component**, `SynergyMatrix`. It gets the players, pairs and
  squad win rate as inputs and sends the clicked pair out as an output, so it doesn't depend
  on the store.
- **A component test for the filter bar.** It uses a fake store, so it doesn't need the
  database, and checks that picking a map reaches the store and that "Clear filters" only
  works when a filter is set.
- **Long chart tables scroll** instead of making the page really long. The map table doesn't,
  because it only has a few rows.
- **The Angular MCP server works in VS Code** through `.vscode/mcp.json`. The project started
  with a config for OpenAI Codex in `.codex/config.toml`, which my editor doesn't read.

**How it works**

I moved the squad win rate into the store, so the synergy page and the player page use the
same number. `teammatesOf` takes the synergy pairs and picks out one player's partners, and
`matchesTogether` finds the matches where two players were on the same team.

**How I used AI**

I wrote `teammatesOf`, `matchesTogether` and their tests, and the checks in the filter bar
test, with Claude giving me the outline and checking my code. Claude wrote the
`SynergyMatrix` component, the new synergy page, the setup of the filter bar test, the
scrolling tables and the MCP config.

**What went wrong**

- I forgot to save `stats.ts`, so the build said `teammatesOf` didn't exist. I turned on Auto
  Save in VS Code.
- Copilot kept suggesting changes in files where they didn't belong, so now I ignore
  suggestions I didn't ask for.

All 19 tests pass, in 3 test files.