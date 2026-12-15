import { findNewMatches, parseMatch } from '../../../supabase/functions/faceit-sync/parse';

const item = (match_id: string) => ({ match_id, finished_at: 1_765_000_000 });

describe('findNewMatches', () => {
  it('skips stored matches and repeated IDs', () => {
    const result = findNewMatches([item('a'), item('b'), item('b'), item('c')], ['a']);
    expect(result.map((m) => m.match_id)).toEqual(['b', 'c']);
  });
});

describe('parseMatch', () => {
  const team = (name: string, win: string, score: string, stats: Record<string, string>) => ({
    team_stats: { Team: name, 'Team Win': win, 'Final Score': score },
    players: [{ player_id: name + '-1', nickname: name, player_stats: stats }],
  });

  it('turns strings into numbers and keeps a missing ADR as null', () => {
    const result = parseMatch(item('a'), {
      rounds: [{
        round_stats: { Map: 'de_mirage', Rounds: '20' },
        teams: [
          team('x', '1', '13', { Kills: '21', Deaths: '12', Assists: '4', Headshots: '9', ADR: '88.4' }),
          team('y', '0', '7', { Kills: '12', Deaths: '18' }),
        ],
      }],
    });
    expect(result?.match).toMatchObject({ map: 'de_mirage', rounds: 20, team1_score: 13, team2_score: 7 });
    expect(result?.players[0]).toMatchObject({ team: 1, won: true, kills: 21, adr: 88.4 });
    expect(result?.players[1]).toMatchObject({ team: 2, won: false, headshots: 0, adr: null });
  });

  it('returns null for a match without stats', () => {
    expect(parseMatch(item('a'), { rounds: [] })).toBeNull();
  });
});
