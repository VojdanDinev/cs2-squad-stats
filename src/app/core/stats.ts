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

export function adjustedWinRate(pair: PairStats,squadWinRate:number,k=10): number {
  return (pair.wins + k * squadWinRate) / (pair.games + k);
}