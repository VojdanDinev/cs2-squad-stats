import { computed, inject, Service, signal } from '@angular/core';
import { PlayedMatch, Player, SyncProgress } from './models';
import { SquadApi } from './squad-api';
import { filterRows, Filters, NO_FILTERS, pairSynergy } from './stats';

type Status = 'loading' | 'ready' | 'error';

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

/** The squad and its matches, shared by every page. */
@Service()
export class SquadStore {
  private readonly api = inject(SquadApi);

  private readonly _players = signal<Player[]>([]);
  private readonly _rows = signal<PlayedMatch[]>([]);
  private readonly _status = signal<Status>('loading');
  private readonly _loadError = signal('');
  private readonly _progress = signal<SyncProgress | null>(null);
  private readonly _syncMessage = signal('');
  private readonly _syncFailed = signal(false);
  private readonly _filters = signal<Filters>(NO_FILTERS);

  readonly players = this._players.asReadonly();
  readonly status = this._status.asReadonly();
  readonly loadError = this._loadError.asReadonly();
  readonly progress = this._progress.asReadonly();
  readonly syncMessage = this._syncMessage.asReadonly();
  readonly syncFailed = this._syncFailed.asReadonly();
  readonly filters = this._filters.asReadonly();

  /** The match rows that pass the chosen filters. Every page's stats use these. */
  readonly filteredRows = computed(() => filterRows(this._rows(), this._filters()));

  /** Every map we've played, for the map dropdown. */
  readonly maps = computed(() => [...new Set(this._rows().map((row) => row.match.map))].sort());

  readonly squadIds = computed(() => new Set(this._players().map((player) => player.id)));
  readonly synergy = computed(() => pairSynergy(this.filteredRows()));
    /** Wins / games over all pairs, used as the average to pull small samples toward. */
  readonly squadWinRate = computed(() => {
    let wins = 0;
    let games = 0;
    for (const pair of this.synergy()) {
      wins += pair.wins;
      games += pair.games;
    }
    return games ? wins / games : 0.5;
  });
  readonly rowsByPlayer = computed(() => {
    const groups = new Map<string, PlayedMatch[]>();
    for (const player of this._players()) groups.set(player.id, []);
    for (const row of this.filteredRows()) groups.get(row.player_id)?.push(row);
    return groups;
  });

  constructor() {
    void this.load();
  }
  setFilters(filters: Partial<Filters>): void {
    this._filters.update((current) => ({
      ...current,
      ...filters,
    }));
  }

  clearFilters(): void {
    this._filters.set(NO_FILTERS);
  }

  async load(): Promise<void> {
    this._status.set('loading');
    try {
      await this.refresh();
      this._status.set('ready');
    } catch (error) {
      this._loadError.set(messageOf(error));
      this._status.set('error');
    }
  }

  /** Adds a player, then downloads their matches. Throws if the nickname is wrong. */
  async add(nickname: string): Promise<void> {
    const player = await this.api.addPlayer(nickname);
    await this.refresh();
    void this.sync(this._players().filter((p) => p.id === player.id));
  }

  /** Syncs one player at a time, showing new data after each one. */
  async sync(players: Player[] = this._players()): Promise<void> {
    if (this._progress() || !players.length) return;
    this._syncMessage.set('');
    this._syncFailed.set(false);
    let saved = 0;
    try {
      for (const [done, player] of players.entries()) {
        this._progress.set({ done, total: players.length, nickname: player.nickname });
        saved += (await this.api.syncPlayer(player.id)).saved;
        await this.refresh();
      }
      this._syncMessage.set(saved ? `Saved ${saved} new matches.` : 'Already up to date.');
    } catch (error) {
      this._syncFailed.set(true);
      this._syncMessage.set(messageOf(error));
    } finally {
      this._progress.set(null);
    }
  }

  private async refresh(): Promise<void> {
    const players = await this.api.players();
    const rows = await this.api.playedMatches(players.map((player) => player.id));
    this._players.set(players);
    this._rows.set(rows);
  }
}
