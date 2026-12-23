import { Component, computed, inject } from '@angular/core';
import { PercentPipe } from '@angular/common';
import { SquadStore } from '../core/squad-store';
import { adjustedWinRate, PairStats } from '../core/stats';
import { StateMessage } from '../shared/state-message';
import { FilterBar } from '../shared/filter-bar';

/** Fewer games than this and the win rate is shown faded, as it says little. */
const MIN_GAMES = 5;

@Component({
  imports: [PercentPipe, StateMessage, FilterBar],
  template: `
    <div class="page-head"><h1>Synergy</h1></div>
    <app-filter-bar />

    @switch (store.status()) {
      @case ('loading') {
        <app-state-message heading="Loading the squad…" />
      }
      @case ('error') {
        <app-state-message
          kind="error"
          heading="The squad didn't load"
          [detail]="store.loadError()"
          action="Try again"
          (acted)="store.load()"
        />
      }
      @default {
        @if (store.players().length > 1) {
          <p class="muted intro">
                        Win rate of each pair on the same team, adjusted for small samples: pairs with few
            games are pulled toward the squad average of {{ squadWinRate() | percent }}. Pairs with
            fewer than {{ minGames }} games together are faded.
          </p>
          <div class="table-scroll" tabindex="0" role="region" aria-label="Pair synergy">
            <table>
              <thead>
                <tr>
                  <td></td>
                  @for (player of store.players(); track player.id) {
                    <th scope="col">{{ player.nickname }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (row of store.players(); track row.id) {
                  <tr>
                    <th scope="row">{{ row.nickname }}</th>
                    @for (col of store.players(); track col.id) {
                      @if (row.id === col.id) {
                        <td class="empty">
                          <span aria-hidden="true">–</span>
                          <span class="visually-hidden">Same player</span>
                        </td>
                      } @else {
                        @let pair = pairOf(row.id, col.id);
                        @if (pair && pair.games) {
                                                    <td
                            [class.good]="rate(pair) > 0.5"
                            [class.bad]="rate(pair) < 0.5"
                            [class.faded]="pair.games < minGames"
                          >
                            <span class="rate">{{ rate(pair) | percent }}</span>
                            <span class="games">{{ pair.games }} {{ pair.games === 1 ? 'game' : 'games' }} · raw {{ pair.wins / pair.games | percent }}</span>
                          </td>
                        } @else {
                          <td class="empty">
                            <span aria-hidden="true">–</span>
                            <span class="visually-hidden">No games together</span>
                          </td>
                        }
                      }
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <app-state-message
            heading="Not enough players"
            detail="Add at least two players on the Squad page to see how pairs do together."
          />
        }
      }
    }
  `,
  styles: `
    .intro { margin: 0 0 1rem; max-width: 60ch; }
    th, td { text-align: center; }
    tbody th { text-align: left; }
    td { line-height: 1.2; }
    .rate { display: block; font-weight: 650; }
    .games { display: block; font-size: 0.8125rem; color: var(--muted); }
    .good { background: color-mix(in srgb, var(--good) 22%, transparent); }
    .bad { background: color-mix(in srgb, var(--bad) 22%, transparent); }
    .good.faded { background: color-mix(in srgb, var(--good) 8%, transparent); }
    .bad.faded { background: color-mix(in srgb, var(--bad) 8%, transparent); }
    .faded .rate { font-weight: 400; color: var(--muted); }
    .empty { color: var(--muted); }
    .visually-hidden {
      position: absolute; width: 1px; height: 1px; overflow: hidden;
      clip-path: inset(50%); white-space: nowrap;
    }
  `,
})
export class SynergyPage {
  protected readonly store = inject(SquadStore);
  protected readonly minGames = MIN_GAMES;
  /** Wins / games over all pairs, used as the average to pull small samples toward. */
protected readonly squadWinRate = computed(() => {
  let wins = 0;
  let games = 0;

  for (const pair of this.store.synergy()) {
    wins += pair.wins;
    games += pair.games;
  }

  return games ? wins / games : 0.5;
});

protected rate(pair: PairStats): number {
  return adjustedWinRate(pair, this.squadWinRate());
}

  private readonly pairs = computed(() => {
    const byKey = new Map<string, PairStats>();
    for (const pair of this.store.synergy()) byKey.set(`${pair.a}|${pair.b}`, pair);
    return byKey;
  });

  protected pairOf(x: string, y: string): PairStats | undefined {
    const [a, b] = [x, y].sort();
    return this.pairs().get(`${a}|${b}`);
  }
}
