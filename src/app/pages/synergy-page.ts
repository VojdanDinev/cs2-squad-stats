import { DatePipe, PercentPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SquadStore } from '../core/squad-store';
import { matchesTogether } from '../core/stats';
import { FilterBar } from '../shared/filter-bar';
import { MapNamePipe } from '../shared/map-name-pipe';
import { StateMessage } from '../shared/state-message';
import { SelectedPair, SynergyMatrix } from '../shared/synergy-matrix';

/** Fewer games than this and the win rate is shown faded, as it says little. */
const MIN_GAMES = 5;

@Component({
  imports: [DatePipe, FilterBar, MapNamePipe, PercentPipe, RouterLink, StateMessage, SynergyMatrix],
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
            Win rate of each pair on the same team, adjusted for small samples: pairs with few games
            are pulled toward the squad average of {{ store.squadWinRate() | percent }}. Pairs with
            fewer than {{ minGames }} games together are faded. Click a pair to see their matches.
          </p>

          <app-synergy-matrix
            [players]="store.players()"
            [pairs]="store.synergy()"
            [squadWinRate]="store.squadWinRate()"
            [minGames]="minGames"
            [selected]="selected()"
            (pairSelected)="select($event)"
          />

          @if (selected(); as pair) {
            <section class="together" aria-live="polite">
              <div class="together-head">
                <h2>{{ nicknameOf(pair.a) }} + {{ nicknameOf(pair.b) }}</h2>
                <button type="button" class="close" (click)="selected.set(null)">Close</button>
              </div>
              <p class="muted">
                {{ together().length }} {{ together().length === 1 ? 'match' : 'matches' }} on the same team
              </p>
              <div class="table-scroll" tabindex="0" role="region" aria-label="Matches together">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Match</th>
                      <th scope="col">Date</th>
                      <th scope="col">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of together(); track row.match_id) {
                      <tr>
                        <th scope="row">
                          <a [routerLink]="['/matches', row.match_id]">{{ row.match.map | mapName }}</a>
                        </th>
                        <td>{{ row.match.finished_at | date: 'd MMM y, HH:mm' }}</td>
                        <td [class.win]="row.won" [class.loss]="!row.won">
                          {{ row.won ? 'Win' : 'Loss' }}
                          {{ row.team === 1 ? row.match.team1_score : row.match.team2_score }}–{{
                            row.team === 1 ? row.match.team2_score : row.match.team1_score
                          }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          }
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
    .together { margin-top: 2rem; }
    .together-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
    .together-head h2 { margin: 0; }
    .together p { margin: 0.25rem 0 0.75rem; }
    .close { background: transparent; color: var(--text); border: 1px solid var(--line); }
  `,
})
export class SynergyPage {
  protected readonly store = inject(SquadStore);
  protected readonly minGames = MIN_GAMES;

  /** The pair whose matches are shown under the matrix, or null for none. */
  protected readonly selected = signal<SelectedPair | null>(null);

  /** The selected pair's matches together, using the filtered matches. */
  protected readonly together = computed(() => {
    const pair = this.selected();
    return pair ? matchesTogether(this.store.filteredRows(), pair.a, pair.b) : [];
  });

  /** Clicking the selected pair again closes the list. */
  protected select(pair: SelectedPair): void {
    const current = this.selected();
    const same = current?.a === pair.a && current?.b === pair.b;
    this.selected.set(same ? null : pair);
  }

  protected nicknameOf(id: string): string {
    return this.store.players().find((p) => p.id === id)?.nickname ?? id;
  }
}