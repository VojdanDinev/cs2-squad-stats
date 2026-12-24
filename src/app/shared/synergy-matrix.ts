import { PercentPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { Player } from '../core/models';
import { adjustedWinRate, PairStats } from '../core/stats';

/** Two players, ids sorted, as one pair. */
export interface SelectedPair {
  a: string;
  b: string;
}

/** A grid of every pair's adjusted win rate. Clicking a cell selects that pair. */
@Component({
  selector: 'app-synergy-matrix',
  imports: [PercentPipe],
  template: `
    <div class="table-scroll" tabindex="0" role="region" aria-label="Pair synergy">
      <table>
        <thead>
          <tr>
            <td></td>
            @for (player of players(); track player.id) {
              <th scope="col">{{ player.nickname }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of players(); track row.id) {
            <tr>
              <th scope="row">{{ row.nickname }}</th>
              @for (col of players(); track col.id) {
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
                      [class.faded]="pair.games < minGames()"
                      [class.selected]="isSelected(pair)"
                    >
                      <button
                        type="button"
                        [attr.aria-pressed]="isSelected(pair)"
                        [attr.aria-label]="row.nickname + ' and ' + col.nickname + ': ' + (rate(pair) | percent) + ' over ' + pair.games + ' games. Show their matches.'"
                        (click)="pairSelected.emit({ a: pair.a, b: pair.b })"
                      >
                        <span class="rate">{{ rate(pair) | percent }}</span>
                        <span class="games">
                          {{ pair.games }} {{ pair.games === 1 ? 'game' : 'games' }} · raw
                          {{ pair.wins / pair.games | percent }}
                        </span>
                      </button>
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
  `,
  styles: `
    th, td { text-align: center; }
    tbody th { text-align: left; }
    td { padding: 0; line-height: 1.2; }
    td.empty { padding: 0.65rem 0.75rem; color: var(--muted); }
    button {
      display: block; width: 100%; padding: 0.65rem 0.75rem; border: 0; border-radius: 0;
      background: transparent; color: var(--text); font: inherit; font-weight: inherit; cursor: pointer;
    }
    button:hover { background: color-mix(in srgb, var(--text) 8%, transparent); }
    .rate { display: block; font-weight: 650; }
    .games { display: block; font-size: 0.8125rem; color: var(--muted); }
    .good { background: color-mix(in srgb, var(--good) 22%, transparent); }
    .bad { background: color-mix(in srgb, var(--bad) 22%, transparent); }
    .good.faded { background: color-mix(in srgb, var(--good) 8%, transparent); }
    .bad.faded { background: color-mix(in srgb, var(--bad) 8%, transparent); }
    .faded .rate { font-weight: 400; color: var(--muted); }
    .selected { outline: 2px solid var(--accent); outline-offset: -2px; }
    .visually-hidden {
      position: absolute; width: 1px; height: 1px; overflow: hidden;
      clip-path: inset(50%); white-space: nowrap;
    }
  `,
})
export class SynergyMatrix {
  readonly players = input.required<Player[]>();
  readonly pairs = input.required<PairStats[]>();
  readonly squadWinRate = input.required<number>();
  readonly minGames = input(5);
  readonly selected = input<SelectedPair | null>(null);
  readonly pairSelected = output<SelectedPair>();

  /** All pairs by their sorted "a|b" key, so each cell can find its pair quickly. */
  private readonly byKey = computed(() => {
    const map = new Map<string, PairStats>();
    for (const pair of this.pairs()) map.set(`${pair.a}|${pair.b}`, pair);
    return map;
  });

  protected pairOf(x: string, y: string): PairStats | undefined {
    const [a, b] = [x, y].sort();
    return this.byKey().get(`${a}|${b}`);
  }

  protected rate(pair: PairStats): number {
    return adjustedWinRate(pair, this.squadWinRate());
  }

  protected isSelected(pair: PairStats): boolean {
    const selected = this.selected();
    return !!selected && selected.a === pair.a && selected.b === pair.b;
  }
}