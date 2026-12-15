export interface Player {
  id: string;
  nickname: string;
  elo: number | null;
  level: number | null;
  last_synced_at: string | null;
}

export interface Match {
  id: string;
  map: string;
  finished_at: string;
  rounds: number;
  team1_name: string;
  team1_score: number;
  team2_name: string;
  team2_score: number;
}

export interface PlayerLine {
  match_id: string;
  player_id: string;
  nickname: string;
  team: 1 | 2;
  won: boolean;
  kills: number;
  deaths: number;
  assists: number;
  headshots: number;
  adr: number | null;
}

/** One player's result in one match, together with the match. */
export interface PlayedMatch extends PlayerLine {
  match: Match;
}

export interface FullMatch extends Match {
  players: PlayerLine[];
}

export interface SyncProgress {
  done: number;
  total: number;
  nickname: string;
}
