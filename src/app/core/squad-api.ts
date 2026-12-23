import { Service } from '@angular/core';
import { createClient, FunctionsHttpError } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';
import { FullMatch, PlayedMatch, Player } from './models';

const PAGE_SIZE = 1000; // Supabase returns at most 1000 rows per request

/** Everything that talks to Supabase. Holds no state. */
@Service()
export class SquadApi {
  private readonly db = createClient(environment.supabaseUrl, environment.supabaseKey, {
    auth: { persistSession: false },
  });

  async players(): Promise<Player[]> {
    const { data, error } = await this.db
      .from('players')
      .select('id, nickname, elo, level, last_synced_at')
      .order('elo', { ascending: false });
    if (error) throw new Error('Could not load the squad from the database.');
    return data;
  }

  async playedMatches(playerIds: string[]): Promise<PlayedMatch[]> {
    const rows: PlayedMatch[] = [];
    if (!playerIds.length) return rows;
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await this.db
        .from('match_players')
        .select('*, match:matches!inner(*)')
        .in('player_id', playerIds)
        .order('match_id')
        .order('player_id')
        .range(from, from + PAGE_SIZE - 1);
      if (error) throw new Error('Could not load the matches from the database.');
      rows.push(...(data as PlayedMatch[]));
      if (data.length < PAGE_SIZE) break;
    }
    return rows.sort((a, b) => b.match.finished_at.localeCompare(a.match.finished_at));
  }

  /** The whole scoreboard of one match, or null if we don't have it. */
  async match(id: string): Promise<FullMatch | null> {
    const { data, error } = await this.db
      .from('matches')
      .select('*, players:match_players(*)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error('Could not load this match from the database.');
    return data as FullMatch | null;
  }
  
  /** One player's saved ELO values, oldest first. */
  async eloHistory(playerId: string): Promise<{ elo: number; recorded_at: string }[]> {
    const { data, error } = await this.db
      .from('elo_snapshots')
      .select('elo, recorded_at')
      .eq('player_id', playerId)
      .order('recorded_at', { ascending: true });

    if (error) throw new Error('Could not load the ELO history.');

    return data;

  }
  addPlayer(nickname: string): Promise<{ id: string; nickname: string }> {
    return this.callFunction({ action: 'add', nickname });
  }

  syncPlayer(playerId: string): Promise<{ saved: number }> {
    return this.callFunction({ action: 'sync', playerId });
  }

  private async callFunction<T>(body: Record<string, string>): Promise<T> {
    const { data, error } = await this.db.functions.invoke('faceit-sync', { body });
    if (!error) return data as T;
    if (error instanceof FunctionsHttpError) {
      const details = await error.context.json().catch(() => null);
      if (details?.error) throw new Error(details.error);
    }
    throw new Error('Could not reach the sync server. Check your connection and try again.');
  }
}
