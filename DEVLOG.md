# Devlog

## 2026-12-15: First version for the checkpoint

The first version was generated with an AI assistant (Claude) from my project proposal.

Decisions in it:

- **Duplicates:** matches use the FACEIT match ID as primary key, and scoreboard rows use
  match ID + player ID. A sync only downloads matches whose scoreboard isn't stored.
  This differs from the proposal ("only ask for matches newer than the last one"),
  because that would skip matches if a sync stopped halfway.
- **K/D:** total kills / total deaths, not the average of each match's K/D.
- **ADR:** weighted by rounds. Matches where FACEIT has no ADR are left out, not counted as 0.
- **ELO:** every sync saves a snapshot, so the ELO chart has data later.

Not done yet: synergy matrix, filters, charts.
