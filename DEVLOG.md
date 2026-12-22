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