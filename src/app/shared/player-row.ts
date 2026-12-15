import { DecimalPipe, PercentPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlayedMatch, Player } from '../core/models';
import { summarize } from '../core/stats';

/** One line of the squad table. An attribute selector keeps the table HTML valid. */
@Component({
  selector: 'tr[appPlayerRow]',
  imports: [DecimalPipe, PercentPipe, RouterLink],
  template: `
    <th scope="row"><a [routerLink]="['/players', player().id]">{{ player().nickname }}</a></th>
    <td>{{ player().elo ?? '–' }}</td>
    <td>{{ player().level ?? '–' }}</td>
    <td>{{ stats().games }}</td>
    <td>{{ (stats().winRate | percent) ?? '–' }}</td>
    <td>{{ (stats().kd | number: '1.2-2') ?? '–' }}</td>
    <td>{{ (stats().adr | number: '1.1-1') ?? '–' }}</td>
    <td>{{ (stats().headshotRate | percent) ?? '–' }}</td>
  `,
})
export class PlayerRow {
  readonly player = input.required<Player>();
  readonly rows = input.required<PlayedMatch[]>();
  protected readonly stats = computed(() => summarize(this.rows()));
}
