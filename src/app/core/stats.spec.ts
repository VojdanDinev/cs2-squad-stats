import { PlayedMatch } from './models';
import { summarize, summarizeByMap } from './stats';

function played(map: string, values: Partial<PlayedMatch>, rounds = 20): PlayedMatch {
  return {
    match_id: 'm', player_id: 'p', nickname: 'me', team: 1, won: true,
    kills: 10, deaths: 10, assists: 0, headshots: 5, adr: 80,
    match: {
      id: 'm', map, rounds, finished_at: '2026-12-01T20:00:00Z',
      team1_name: 'a', team1_score: 13, team2_name: 'b', team2_score: 7,
    },
    ...values,
  };
}

describe('summarize', () => {
  it('divides total kills by total deaths instead of averaging each match', () => {
    const stats = summarize([
      played('de_nuke', { kills: 30, deaths: 10 }),
      played('de_nuke', { kills: 2, deaths: 10, won: false }),
    ]);
    expect(stats.kd).toBeCloseTo(1.6);
    expect(stats.winRate).toBe(0.5);
  });

  it('weights ADR by rounds and ignores matches without ADR', () => {
    const stats = summarize([
      played('de_nuke', { adr: 100 }, 30),
      played('de_nuke', { adr: 60 }, 10),
      played('de_nuke', { adr: null }, 20),
    ]);
    expect(stats.adr).toBeCloseTo(90);
  });

  it('returns null, not NaN, when there are no matches', () => {
    expect(summarize([])).toEqual({
      games: 0, wins: 0, winRate: null, kd: null, adr: null, headshotRate: null,
    });
  });

  it('does not divide by zero deaths', () => {
    expect(summarize([played('de_nuke', { kills: 5, deaths: 0 })]).kd).toBe(5);
  });
});

describe('summarizeByMap', () => {
  it('groups matches and puts the most played map first', () => {
    const maps = summarizeByMap([played('de_nuke', {}), played('de_mirage', {}), played('de_mirage', { won: false })]);
    expect(maps.map((m) => [m.map, m.games, m.winRate])).toEqual([
      ['de_mirage', 2, 0.5],
      ['de_nuke', 1, 1],
    ]);
  });
});
