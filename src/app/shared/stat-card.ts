import { Component, input } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  template: `
    <dt>{{ label() }}</dt>
    <dd>{{ value() ?? '–' }}</dd>
  `,
  styles: `
    :host { display: block; padding: 0.9rem 1rem; background: var(--surface); border-radius: 8px; }
    dt { color: var(--muted); font-size: 0.875rem; }
    dd { margin: 0.15rem 0 0; font-size: 1.6rem; font-weight: 650; font-variant-numeric: tabular-nums; }
  `,
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input.required<string | number | null>();
}
