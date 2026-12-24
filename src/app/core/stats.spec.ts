import { PlayedMatch } from './models';
import { adjustedWinRate, filterRows, NO_FILTERS, pairSynergy, summarize, summarizeByMap , summarizeByDay, teammatesOf, matchesTogether} from './stats';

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
 describe('pairSynergy', () => {
  it('counts teammates and skips players on opposite teams', () => {
    const rows = [
      played('de_nuke', { match_id: 'm1', player_id: 'vokle', team: 1, won: true }),
      played('de_nuke', { match_id: 'm1', player_id: 'marko', team: 1, won: true }),
      played('de_nuke', { match_id: 'm2', player_id: 'vokle', team: 1, won: false }),
      played('de_nuke', { match_id: 'm2', player_id: 'marko', team: 1, won: false }),
      // m3: Ana and Vokle are opponents, so it must not count
      played('de_nuke', { match_id: 'm3', player_id: 'vokle', team: 1, won: true }),
      played('de_nuke', { match_id: 'm3', player_id: 'ana', team: 2, won: false }),
      played('de_nuke', { match_id: 'm4', player_id: 'vokle', team: 1, won: true }),
      played('de_nuke', { match_id: 'm4', player_id: 'ana', team: 1, won: true }),
    ];

    const result = pairSynergy(rows);

    expect(result.length).toBe(2);
    expect(result.find((p) => p.a === 'marko' && p.b === 'vokle')).toMatchObject({ games: 2, wins: 1 });
    expect(result.find((p) => p.a === 'ana' && p.b === 'vokle')).toMatchObject({ games: 1, wins: 1 });
  });
});


describe('adjustedWinRate', () => {
  it('pulls a small sample toward the squad average', () => {
    const pair = { a: 'ana', b: 'vokle', games: 3, wins: 3 };

    expect(adjustedWinRate(pair, 0.5)).toBeCloseTo(0.615);
  });
});

describe('filterRows', () => {
  // m1: Vokle and Marko on Mirage, 1 December. m2: Vokle alone on Nuke, 15 December.
  const rows = [
    played('de_mirage', { match_id: 'm1', player_id: 'vokle' }),
    played('de_mirage', { match_id: 'm1', player_id: 'marko' }),
    played('de_nuke', { match_id: 'm2', player_id: 'vokle' }),
  ];

  rows[0].match = { ...rows[0].match, id: 'm1', finished_at: '2026-12-01T20:00:00Z' };
  rows[1].match = rows[0].match;
  rows[2].match = { ...rows[2].match, id: 'm2', finished_at: '2026-12-15T20:00:00Z' };

  /** The match IDs of the rows that are left, to check which rows survived. */
  const ids = (filtered: typeof rows) => filtered.map((r) => r.match_id);

  it('keeps everything with no filters', () => {
    expect(ids(filterRows(rows, NO_FILTERS))).toEqual(['m1', 'm1', 'm2']);
  });

  it('filters by map', () => {
    expect(ids(filterRows(rows, { ...NO_FILTERS, map: 'de_nuke' }))).toEqual(['m2']);
  });

  it('filters by date', () => {
    expect(ids(filterRows(rows, { ...NO_FILTERS, from: '2026-12-10' }))).toEqual(['m2']);
    expect(ids(filterRows(rows, { ...NO_FILTERS, to: '2026-12-10' }))).toEqual(['m1', 'm1']);
  });

  it('keeps only matches with enough of us', () => {
    expect(ids(filterRows(rows, { ...NO_FILTERS, minSquad: 2 }))).toEqual(['m1', 'm1']);
  });
});

describe('summarizeByDay', () => {
  it('makes one summary per day, oldest first', () => {
    const late = played('de_nuke', { match_id: 'm1' });
    late.match = { ...late.match, finished_at: '2026-12-15T20:00:00Z' };

    const early1 = played('de_nuke', { match_id: 'm2', won: false });
    early1.match = { ...early1.match, finished_at: '2026-12-01T18:00:00Z' };

    const early2 = played('de_nuke', { match_id: 'm3' });
    early2.match = { ...early2.match, finished_at: '2026-12-01T21:00:00Z' };

    const days = summarizeByDay([late, early1, early2]);

    expect(days.length).toBe(2);
    expect(days[0].day).toBe('2026-12-01');
    expect(days[1].day).toBe('2026-12-15');

    expect(days[0].games).toBe(2);
    expect(days[0].winRate).toBeCloseTo(0.5);
  });
});

describe('teammatesOf', () => {
  it("lists a player's teammates, best first", () => {
    const pairs = [
      { a: 'ana', b: 'vokle', games: 20, wins: 15 },
      { a: 'marko', b: 'vokle', games: 20, wins: 5 },
      { a: 'ana', b: 'marko', games: 20, wins: 10 },
    ];

    const result = teammatesOf(pairs, 'vokle', 0.5);

    expect(result.map((teammate) => teammate.id)).toEqual(['ana', 'marko']);
  });
});
describe('matchesTogether', () => {
  it('finds matches where both were on the same team, newest first', () => {
    const rows = [
      played('de_nuke', { match_id: 'm1', player_id: 'vokle', team: 1 }),
      played('de_nuke', { match_id: 'm1', player_id: 'ana', team: 1 }),
      played('de_nuke', { match_id: 'm2', player_id: 'vokle', team: 1 }),
      played('de_nuke', { match_id: 'm2', player_id: 'ana', team: 2 }),
      played('de_nuke', { match_id: 'm3', player_id: 'vokle', team: 2 }),
      played('de_nuke', { match_id: 'm3', player_id: 'ana', team: 2 }),
    ];

    rows[0].match = rows[1].match = {
      ...rows[0].match,
      id: 'm1',
      finished_at: '2026-12-01T20:00:00Z',
    };

    rows[4].match = rows[5].match = {
      ...rows[4].match,
      id: 'm3',
      finished_at: '2026-12-10T20:00:00Z',
    };

    const result = matchesTogether(rows, 'vokle', 'ana');

    expect(result.map((row) => row.match_id)).toEqual(['m3', 'm1']);
    expect(result.every((row) => row.player_id === 'vokle')).toBe(true);
  });
});