import { Component, inject } from '@angular/core';
import { SquadStore } from '../core/squad-store';
import { AddPlayer } from '../shared/add-player';
import { PlayerRow } from '../shared/player-row';
import { StateMessage } from '../shared/state-message';
import { SyncBanner } from '../shared/sync-banner';
import { FilterBar } from '../shared/filter-bar';

@Component({
    imports: [AddPlayer, PlayerRow, StateMessage, SyncBanner, FilterBar],
  template: `
    <div class="page-head">
      <h1>Squad</h1>
      @if (store.players().length) {
        <app-sync-banner />
      }
    </div>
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
        @if (store.players().length) {
          <div class="table-scroll" tabindex="0" role="region" aria-label="Squad stats">
            <table>
              <thead>
                <tr>
                  <th scope="col">Player</th>
                  <th scope="col">ELO</th>
                  <th scope="col">Level</th>
                  <th scope="col">Matches</th>
                  <th scope="col">Win rate</th>
                  <th scope="col">K/D</th>
                  <th scope="col">ADR</th>
                  <th scope="col">HS %</th>
                </tr>
              </thead>
              <tbody>
                @for (player of store.players(); track player.id) {
                  <tr appPlayerRow [player]="player" [rows]="store.rowsByPlayer().get(player.id) ?? []"></tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <app-state-message
            heading="No players yet"
            detail="Add yourself by your FACEIT nickname, then add your friends."
          />
        }
        <app-add-player />
      }
    }
  `,
  styles: `app-add-player { display: block; margin-top: 2rem; }`,
})
export class SquadPage {
  protected readonly store = inject(SquadStore);
}
