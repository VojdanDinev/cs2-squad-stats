import { DecimalPipe, PercentPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlayerLine } from '../core/models';

/** One team's half of the scoreboard, with our players highlighted. */
@Component({
  selector: 'app-scoreboard',
  imports: [DecimalPipe, PercentPipe, RouterLink],
  template: `
    <div class="table-scroll" tabindex="0" role="region" [attr.aria-label]="team() + ' scoreboard'">
      <table>
        <caption>{{ team() }} <span>{{ score() }}</span></caption>
        <thead>
          <tr>
            <th scope="col">Player</th>
            <th scope="col">Kills</th>
            <th scope="col">Deaths</th>
            <th scope="col">Assists</th>
            <th scope="col">ADR</th>
            <th scope="col">HS %</th>
          </tr>
        </thead>
        <tbody>
          @for (line of sorted(); track line.player_id) {
            <tr [class.ours]="squadIds().has(line.player_id)">
              <th scope="row">
                @if (squadIds().has(line.player_id)) {
                  <a [routerLink]="['/players', line.player_id]">{{ line.nickname }}</a>
                  <span class="tag">squad</span>
                } @else {
                  {{ line.nickname }}
                }
              </th>
              <td>{{ line.kills }}</td>
              <td>{{ line.deaths }}</td>
              <td>{{ line.assists }}</td>
              <td>{{ (line.adr | number: '1.1-1') ?? '–' }}</td>
              <td>{{ line.kills ? (line.headshots / line.kills | percent) : '–' }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    caption span { margin-left: 0.5rem; color: var(--accent); }
    .ours { background: var(--highlight); }
    .tag { margin-left: 0.5rem; font-size: 0.8rem; font-weight: 400; color: var(--muted); }
  `,
})
export class Scoreboard {
  readonly team = input.required<string>();
  readonly score = input.required<number>();
  readonly lines = input.required<PlayerLine[]>();
  readonly squadIds = input.required<ReadonlySet<string>>();
  protected readonly sorted = computed(() => [...this.lines()].sort((a, b) => b.kills - a.kills));
}
