// Plain functions with no Deno or network code, so Vitest can test them.

export interface FaceitPlayer {
  player_id: string;
  nickname: string;
  player_stats: Record<string, string>;
}
export interface FaceitTeam {
  team_stats: Record<string, string>;
  players: FaceitPlayer[];
}
export interface FaceitMatchStats {
  rounds: { round_stats: Record<string, string>; teams: FaceitTeam[] }[];
}
export interface HistoryItem {
  match_id: string;
  finished_at: number; // seconds
}

const toInt = (value: string | undefined) => Number.parseInt(value ?? '', 10) || 0;

/** Matches from the history that aren't stored yet, each listed once. */
export function findNewMatches(history: HistoryItem[], storedIds: Iterable<string>): HistoryItem[] {
  const seen = new Set(storedIds);
  return history.filter((item) => {
    if (seen.has(item.match_id)) return false;
    seen.add(item.match_id);
    return true;
  });
}

/** Turns FACEIT's answer (where every number is a string) into our database rows. */
export function parseMatch(item: HistoryItem, stats: FaceitMatchStats) {
  const game = stats.rounds[0]; // normal matchmaking is best of 1
  if (!game || game.teams.length !== 2) return null;
  const [team1, team2] = game.teams;

  return {
    match: {
      id: item.match_id,
      map: game.round_stats['Map'] ?? 'unknown',
      finished_at: new Date(item.finished_at * 1000).toISOString(),
      rounds: toInt(game.round_stats['Rounds']),
      team1_name: team1.team_stats['Team'] ?? 'Team 1',
      team1_score: toInt(team1.team_stats['Final Score']),
      team2_name: team2.team_stats['Team'] ?? 'Team 2',
      team2_score: toInt(team2.team_stats['Final Score']),
    },
    players: game.teams.flatMap((team, index) =>
      team.players.map((player) => {
        const s = player.player_stats;
        const adr = Number.parseFloat(s['ADR'] ?? '');
        return {
          match_id: item.match_id,
          player_id: player.player_id,
          nickname: player.nickname,
          team: index + 1,
          won: team.team_stats['Team Win'] === '1',
          kills: toInt(s['Kills']),
          deaths: toInt(s['Deaths']),
          assists: toInt(s['Assists']),
          headshots: toInt(s['Headshots']),
          adr: Number.isNaN(adr) ? null : adr, // missing on some older matches
        };
      }),
    ),
  };
}
