import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { Component, computed, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SquadStore } from '../core/squad-store';
import { summarize, summarizeByDay, summarizeByMap, teammatesOf } from '../core/stats';
import { ChartCard } from '../shared/chart-card';
import { MapNamePipe } from '../shared/map-name-pipe';
import { StatCard } from '../shared/stat-card';
import { StateMessage } from '../shared/state-message';
import { FilterBar } from '../shared/filter-bar';
import { SquadApi } from '../core/squad-api';

@Component({
  imports: [ChartCard, DatePipe, DecimalPipe, MapNamePipe, PercentPipe, RouterLink, StatCard, StateMessage, FilterBar],
  template: `
    @if (store.status() === 'loading') {
      <app-state-message heading="Loading player…" />
    } @else if (store.status() === 'error') {
      <app-state-message
        kind="error"
        heading="This player didn't load"
        [detail]="store.loadError()"
        action="Try again"
        (acted)="store.load()"
      />
    } @else if (player(); as p) {
      <h1>{{ p.nickname }}</h1>
      <app-filter-bar />
      <dl class="cards">
        <app-stat-card label="ELO" [value]="p.elo" />
        <app-stat-card label="Win rate" [value]="stats().winRate | percent" />
        <app-stat-card label="K/D" [value]="stats().kd | number: '1.2-2'" />
        <app-stat-card label="ADR" [value]="stats().adr | number: '1.1-1'" />
        <app-stat-card label="Headshots" [value]="stats().headshotRate | percent" />
      </dl>

      @if (rows().length) {
        <h2>Maps</h2>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Stats per map">
          <table>
            <thead>
              <tr>
                <th scope="col">Map</th>
                <th scope="col">Matches</th>
                <th scope="col">Win rate</th>
                <th scope="col">K/D</th>
                <th scope="col">ADR</th>
              </tr>
            </thead>
            <tbody>
              @for (map of maps(); track map.map) {
                <tr>
                  <th scope="row">{{ map.map | mapName }}</th>
                  <td>{{ map.games }}</td>
                  <td>{{ map.winRate | percent }}</td>
                  <td>{{ map.kd | number: '1.2-2' }}</td>
                  <td>{{ (map.adr | number: '1.1-1') ?? '–' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
                @if (teammates().length) {
          <h2>Best teammates</h2>
          <div class="table-scroll" tabindex="0" role="region" aria-label="Best teammates">
            <table>
              <thead>
                <tr>
                  <th scope="col">Teammate</th>
                  <th scope="col">Win rate</th>
                  <th scope="col">Games together</th>
                  <th scope="col">Raw</th>
                </tr>
              </thead>
              <tbody>
                @for (t of teammates(); track t.id) {
                  <tr>
                    <th scope="row"><a [routerLink]="['/players', t.id]">{{ nicknameOf(t.id) }}</a></th>
                    <td [class.win]="t.rate > 0.5" [class.loss]="t.rate < 0.5">{{ t.rate | percent }}</td>
                    <td>{{ t.games }}</td>
                    <td>{{ t.wins / t.games | percent }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
        <h2>Over time</h2>
        <div class="charts">
          <app-chart-card title="K/D per day" [labels]="dayLabels()" [values]="kdByDay()" valueFormat="decimal" valueHeader="K/D" />
          <app-chart-card title="ADR per day" [labels]="dayLabels()" [values]="adrByDay()" valueHeader="ADR" />
          <app-chart-card
            title="Win rate per map"
            type="bar"
            [labels]="mapLabels()"
            [values]="winRateByMap()"
            valueFormat="percent"
            labelHeader="Map"
            valueHeader="Win rate"
            [scrollTable]="false"
          />
                    @if (eloPoints().length) {
            <app-chart-card
              title="ELO at each sync"
              [labels]="eloLabels()"
              [values]="eloValues()"
              valueFormat="integer"
              labelHeader="Synced"
              valueHeader="ELO"
            />
          }
        </div>

        <h2>Last {{ recent().length }} matches</h2>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Recent matches">
          <table>
            <thead>
              <tr>
                <th scope="col">Match</th>
                <th scope="col">Date</th>
                <th scope="col">Result</th>
                <th scope="col">K / D / A</th>
                <th scope="col">ADR</th>
              </tr>
            </thead>
            <tbody>
              @for (row of recent(); track row.match_id) {
                <tr>
                  <th scope="row">
                    <a [routerLink]="['/matches', row.match_id]">{{ row.match.map | mapName }}</a>
                  </th>
                  <td>{{ row.match.finished_at | date: 'd MMM, HH:mm' }}</td>
                  <td [class.win]="row.won" [class.loss]="!row.won">
                    {{ row.won ? 'Win' : 'Loss' }}
                    {{ row.team === 1 ? row.match.team1_score : row.match.team2_score }}–{{
                      row.team === 1 ? row.match.team2_score : row.match.team1_score
                    }}
                  </td>
                  <td>{{ row.kills }} / {{ row.deaths }} / {{ row.assists }}</td>
                  <td>{{ (row.adr | number: '1.1-1') ?? '–' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <app-state-message
          heading="No matches saved yet"
          detail="Go to the squad page and press Sync matches."
        />
      }
    } @else {
      <app-state-message
        heading="This player isn't in the squad"
        detail="Check the link, or add them on the squad page."
      />
    }
  `,
  styles: `
    .charts { display: grid; grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr)); gap: 1rem; }
  `,
})
export class PlayerPage {
  readonly id = input.required<string>(); // from the route
  protected readonly store = inject(SquadStore);

  protected readonly player = computed(() => this.store.players().find((p) => p.id === this.id()));
  protected readonly rows = computed(() => this.store.rowsByPlayer().get(this.id()) ?? []);
  protected readonly stats = computed(() => summarize(this.rows()));
  protected readonly maps = computed(() => summarizeByMap(this.rows()));
  protected readonly recent = computed(() => this.rows().slice(0, 20));

  // Chart data
  private readonly mapName = new MapNamePipe();
  protected readonly days = computed(() => summarizeByDay(this.rows()));
  protected readonly dayLabels = computed(() =>
    this.days().map((d) =>
      new Date(`${d.day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    ),
  );
  protected readonly kdByDay = computed(() => this.days().map((d) => d.kd));
  protected readonly adrByDay = computed(() => this.days().map((d) => d.adr));
  protected readonly mapLabels = computed(() => this.maps().map((m) => this.mapName.transform(m.map)));
  protected readonly winRateByMap = computed(() => this.maps().map((m) => m.winRate));

  // ELO history, loaded from the database when the page opens
  private readonly api = inject(SquadApi);

  protected readonly elo = resource({
    params: () => this.id(),
    loader: ({ params }) => this.api.eloHistory(params),
  });

  /** The loaded snapshots, or an empty list while loading or after an error. */
  protected readonly eloPoints = computed(() => (this.elo.hasValue() ? this.elo.value() : []));

  protected readonly eloLabels = computed(() =>
    this.eloPoints().map((s) =>
      new Date(s.recorded_at).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    ),
  );

  protected readonly eloValues = computed(() => this.eloPoints().map((s) => s.elo));

  // Teammates, best adjusted win rate first
  protected readonly teammates = computed(() =>
    teammatesOf(this.store.synergy(), this.id(), this.store.squadWinRate()),
  );

  protected nicknameOf(id: string): string {
    return this.store.players().find((p) => p.id === id)?.nickname ?? id;
  }
}


