import { createClient } from 'npm:@supabase/supabase-js@2';
import { findNewMatches, parseMatch, type FaceitMatchStats, type HistoryItem } from './parse.ts';

const FACEIT_URL = 'https://open.faceit.com/data/v4';
const MAX_SQUAD = 10;
const HISTORY_LIMIT = 50;
const PARALLEL = 5;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-region',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

class AppError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const secretKeys = Deno.env.get('SUPABASE_SECRET_KEYS');
const db = createClient(
  Deno.env.get('SUPABASE_URL')!,
  (secretKeys && JSON.parse(secretKeys)['default']) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

/** Calls FACEIT. Returns null on 404, and waits and retries when rate limited. */
async function faceit<T>(path: string): Promise<T | null> {
  const key = Deno.env.get('FACEIT_API_KEY');
  if (!key) throw new AppError('FACEIT_API_KEY is not set in Supabase.', 500);

  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(FACEIT_URL + path, { headers: { Authorization: `Bearer ${key}` } });
    if (res.ok) return await res.json();
    await res.body?.cancel();
    if (res.status === 404) return null;
    if (res.status === 401 || res.status === 403) {
      throw new AppError('FACEIT rejected the API key.', 502);
    }
    if (res.status !== 429 && res.status < 500) break;
    await new Promise((done) => setTimeout(done, 1000 * 2 ** attempt));
  }
  throw new AppError('FACEIT is down or rate limiting us. Try again in a minute.', 503);
}

interface Profile {
  player_id: string;
  nickname: string;
  games?: { cs2?: { faceit_elo: number; skill_level: number } };
}

async function addPlayer(nickname: string) {
  const profile = await faceit<Profile>(`/players?nickname=${encodeURIComponent(nickname)}`);
  if (!profile) throw new AppError(`No FACEIT player is called "${nickname}".`, 404);
  const cs2 = profile.games?.cs2;
  if (!cs2) throw new AppError(`${profile.nickname} has no CS2 profile on FACEIT.`, 404);

  const { data: squad, error: readError } = await db.from('players').select('id');
  if (readError) throw readError;
  if (squad.length >= MAX_SQUAD && !squad.some((p) => p.id === profile.player_id)) {
    throw new AppError(`The squad is full (${MAX_SQUAD} players).`, 409);
  }

  const { error } = await db.from('players').upsert({
    id: profile.player_id,
    nickname: profile.nickname,
    elo: cs2.faceit_elo,
    level: cs2.skill_level,
  });
  if (error) throw error;
  return { id: profile.player_id, nickname: profile.nickname };
}

async function saveMatch(item: HistoryItem): Promise<boolean> {
  const stats = await faceit<FaceitMatchStats>(`/matches/${item.match_id}/stats`);
  const rows = stats && parseMatch(item, stats);
  if (!rows) return false; // cancelled matches have no stats

  // Upserts, so two syncs running at once can't create duplicates.
  const match = await db.from('matches').upsert(rows.match);
  if (match.error) throw match.error;
  const players = await db.from('match_players').upsert(rows.players);
  if (players.error) throw players.error;
  return true;
}

async function syncPlayer(playerId: string) {
  const { data: known, error } = await db.from('players').select('id').eq('id', playerId).maybeSingle();
  if (error) throw error;
  if (!known) throw new AppError('That player is not in the squad.', 404);

  const id = encodeURIComponent(playerId);
  const [profile, history] = await Promise.all([
    faceit<Profile>(`/players/${id}`),
    faceit<{ items: HistoryItem[] }>(`/players/${id}/history?game=cs2&offset=0&limit=${HISTORY_LIMIT}`),
  ]);
  const items = history?.items ?? [];

  // A match counts as stored once its scoreboard is in, not just its header.
  const stored = await db
    .from('match_players')
    .select('match_id')
    .eq('player_id', playerId)
    .in('match_id', items.map((item) => item.match_id));
  if (stored.error) throw stored.error;
  const fresh = findNewMatches(items, stored.data.map((row) => row.match_id));

  let saved = 0;
  for (let i = 0; i < fresh.length; i += PARALLEL) {
    const results = await Promise.all(fresh.slice(i, i + PARALLEL).map(saveMatch));
    saved += results.filter(Boolean).length;
  }

  const cs2 = profile?.games?.cs2;
  const update = await db
    .from('players')
    .update({
      last_synced_at: new Date().toISOString(),
      ...(cs2 && { elo: cs2.faceit_elo, level: cs2.skill_level, nickname: profile!.nickname }),
    })
    .eq('id', playerId);
  if (update.error) throw update.error;
  if (cs2) {
    const snapshot = await db.from('elo_snapshots').insert({ player_id: playerId, elo: cs2.faceit_elo });
    if (snapshot.error) throw snapshot.error;
  }
  return { saved };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === 'add' && typeof body.nickname === 'string' && body.nickname.trim()) {
      return Response.json(await addPlayer(body.nickname.trim()), { headers: cors });
    }
    if (body.action === 'sync' && typeof body.playerId === 'string') {
      return Response.json(await syncPlayer(body.playerId), { headers: cors });
    }
    throw new AppError('Unknown request.', 400);
  } catch (error) {
    const known = error instanceof AppError;
    if (!known) console.error(error);
    return Response.json(
      { error: known ? error.message : 'Something went wrong while saving. Check the function logs.' },
      { status: known ? error.status : 500, headers: cors },
    );
  }
});
