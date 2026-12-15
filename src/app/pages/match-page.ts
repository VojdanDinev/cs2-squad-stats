import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, resource } from '@angular/core';
import { SquadApi } from '../core/squad-api';
import { SquadStore } from '../core/squad-store';
import { MapNamePipe } from '../shared/map-name-pipe';
import { Scoreboard } from '../shared/scoreboard';
import { StateMessage } from '../shared/state-message';

@Component({
  imports: [DatePipe, MapNamePipe, Scoreboard, StateMessage],
  template: `
    @if (match.isLoading()) {
      <app-state-message heading="Loading match…" />
    } @else if (match.error()) {
      <app-state-message
        kind="error"
        heading="This match didn't load"
        detail="Check your connection and try again."
        action="Try again"
        (acted)="match.reload()"
      />
    } @else if (match.value(); as m) {
      <h1>{{ m.map | mapName }} {{ m.team1_score }}–{{ m.team2_score }}</h1>
      <p class="muted">{{ m.finished_at | date: 'd MMMM y, HH:mm' }} · {{ m.rounds }} rounds</p>
      <app-scoreboard [team]="m.team1_name" [score]="m.team1_score" [lines]="team1()" [squadIds]="store.squadIds()" />
      <app-scoreboard [team]="m.team2_name" [score]="m.team2_score" [lines]="team2()" [squadIds]="store.squadIds()" />
    } @else {
      <app-state-message heading="We don't have this match" detail="Check the link, or sync your matches again." />
    }
  `,
  styles: `app-scoreboard { display: block; margin-top: 1.75rem; }`,
})
export class MatchPage {
  readonly id = input.required<string>(); // from the route
  private readonly api = inject(SquadApi);
  protected readonly store = inject(SquadStore);

  protected readonly match = resource({
    params: () => this.id(),
    loader: ({ params }) => this.api.match(params),
  });
  private readonly lines = computed(() => (this.match.hasValue() ? (this.match.value()?.players ?? []) : []));
  protected readonly team1 = computed(() => this.lines().filter((line) => line.team === 1));
  protected readonly team2 = computed(() => this.lines().filter((line) => line.team === 2));
}
