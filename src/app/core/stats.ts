import { PlayedMatch } from './models';

export interface Summary {
  games: number;
  wins: number;
  winRate: number | null;
  kd: number | null;
  adr: number | null;
  headshotRate: number | null;
}

export interface MapSummary extends Summary {
  map: string;
}

/**
 * Adds up totals first and divides at the end. Averaging each match's K/D
 * instead would give a 3-kill game as much weight as a 30-kill game.
 */
export function summarize(rows: PlayedMatch[]): Summary {
  let wins = 0, kills = 0, deaths = 0, headshots = 0, damage = 0, adrRounds = 0;
  for (const row of rows) {
    if (row.won) wins++;
    kills += row.kills;
    deaths += row.deaths;
    headshots += row.headshots;
    if (row.adr !== null) {
      damage += row.adr * row.match.rounds;
      adrRounds += row.match.rounds;
    }
  }
  return {
    games: rows.length,
    wins,
    winRate: rows.length ? wins / rows.length : null,
    kd: rows.length ? kills / Math.max(deaths, 1) : null,
    adr: adrRounds ? damage / adrRounds : null,
    headshotRate: kills ? headshots / kills : null,
  };
}

/** One summary per map, most played first. */
export function summarizeByMap(rows: PlayedMatch[]): MapSummary[] {
  const groups = new Map<string, PlayedMatch[]>();
  for (const row of rows) {
    const group = groups.get(row.match.map);
    if (group) group.push(row);
    else groups.set(row.match.map, [row]);
  }
  return [...groups]
    .map(([map, group]) => ({ map, ...summarize(group) }))
    .sort((a, b) => b.games - a.games || a.map.localeCompare(b.map));
}

export interface PairStats {
  a: string;
  b: string;
  games: number;
  wins: number;
}

export function pairSynergy(rows: PlayedMatch[]): PairStats[] {
  const matches = new Map<string, PlayedMatch[]>();
  for (const row of rows) {
    if (!matches.has(row.match_id)) {
      matches.set(row.match_id, []);
    }
    matches.get(row.match_id)!.push(row);
  }

  const pairs = new Map<string, PairStats>();
  for (const matchRows of matches.values()) {
    for (let i = 0; i < matchRows.length; i++) {
      for (let j = i + 1; j < matchRows.length; j++) {
        const rowA = matchRows[i];
        const rowB = matchRows[j];

        if (rowA.team !== rowB.team) continue;

        const [a, b] = [rowA.player_id, rowB.player_id].sort();
        const key = `${a}|${b}`;
        if (!pairs.has(key)) {
          pairs.set(key, { a, b, games: 0, wins: 0 });
        }
        const pair = pairs.get(key)!;
        pair.games++;
        if (rowA.won) {
          pair.wins++;

        }
      }


    }
  }
  return [...pairs.values()];
}

export function adjustedWinRate(pair: PairStats, squadWinRate: number, k = 10): number {
  return (pair.wins + k * squadWinRate) / (pair.games + k);
}

export interface Filters {
  from: string | null;
  to: string | null;
  map: string | null;
  minSquad: number;
}

export const NO_FILTERS: Filters = {
  from: null,
  to: null,
  map: null,
  minSquad: 1,
};

/** Keeps only the rows that match every filter. */
export function filterRows(rows: PlayedMatch[], filters: Filters): PlayedMatch[] {
  // Count squad players per match.
  const squadCounts = new Map<string, number>();

  for (const row of rows) {
    const matchId = row.match_id;
    squadCounts.set(matchId, (squadCounts.get(matchId) ?? 0) + 1);
  }

  return rows.filter((row) => {
    const day = row.match.finished_at.slice(0, 10);

    // Apply filters.
    if (filters.map !== null && row.match.map !== filters.map) {
      return false;
    }

    if (filters.from !== null && day < filters.from) {
      return false;
    }

    if (filters.to !== null && day > filters.to) {
      return false;
    }

    if ((squadCounts.get(row.match_id) ?? 0) < filters.minSquad) {
      return false;
    }

    return true;
  });
}
export interface DaySummary extends Summary {
  day: string;
}
/** One summary per day played, oldest first, for the charts. */
export function summarizeByDay(rows: PlayedMatch[]): DaySummary[] {
  const groups = new Map<string, PlayedMatch[]>();

  // Group rows by day
  for (const row of rows) {
    const day = row.match.finished_at.slice(0, 10);

    if (!groups.has(day)) {
      groups.set(day, []);
    }

    groups.get(day)!.push(row);
  }

  // Build summaries and sort oldest first
  return Array.from(groups, ([day, group]) => ({
    day,
    ...summarize(group),
  })).sort((a, b) => a.day.localeCompare(b.day));
}
export interface Teammate {
  id: string;
  games: number;
  wins: number;
  rate: number;
}

/** A player's teammates from the synergy pairs, best adjusted win rate first. */
export function teammatesOf(
  pairs: PairStats[],
  playerId: string,
  squadWinRate: number,
): Teammate[] {
  return pairs
    //  Keep only pairs containing this player
    .filter((pair) => pair.a === playerId || pair.b === playerId)

    //  Convert pairs into teammates
    .map((pair) => ({
      id: pair.a === playerId ? pair.b : pair.a,
      games: pair.games,
      wins: pair.wins,
      rate: adjustedWinRate(pair, squadWinRate),
    }))

    // Sort highest adjusted win rate first
    .sort((a, b) => b.rate - a.rate);
}

/** Matches where both players were on the same team, newest first. Returns player a's row for each. */
export function matchesTogether(rows: PlayedMatch[], a: string, b: string): PlayedMatch[] {
  // b's team in each of b's matches
  const bMatches = new Map<string, number>();
  for (const row of rows) {
    if (row.player_id === b) bMatches.set(row.match_id, row.team);
  }

  // a's rows where b was on the same team
  return rows
    .filter((row) => row.player_id === a && bMatches.get(row.match_id) === row.team)
    .sort((x, y) => new Date(y.match.finished_at).getTime() - new Date(x.match.finished_at).getTime());
}