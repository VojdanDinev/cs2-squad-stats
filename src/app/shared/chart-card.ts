import { Component, DestroyRef, ElementRef, effect, inject, input, viewChild } from '@angular/core';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

export type ValueFormat = 'percent' | 'decimal' | 'number'| 'integer';

/** One chart with a hover tooltip, plus the same data as a table for screen readers. */
@Component({
  selector: 'app-chart-card',
  template: `
    <figure>
      <figcaption>{{ title() }}</figcaption>
      <div class="canvas-box">
        <canvas #canvas role="img" [attr.aria-label]="title() + '. The same data is in the table below.'"></canvas>
      </div>
      <details>
        <summary>Show as a table</summary>
                <div class="table-scroll" [class.limited]="scrollTable()" tabindex="0" role="region" [attr.aria-label]="title() + ' as a table'">
          <table>
            <thead>
              <tr>
                <th scope="col">{{ labelHeader() }}</th>
                <th scope="col">{{ valueHeader() }}</th>
              </tr>
            </thead>
            <tbody>
              @for (label of labels(); track $index) {
                <tr>
                  <th scope="row">{{ label }}</th>
                  <td>{{ format(values()[$index]) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  `,
  styles: `
    :host { display: block; }
    figure { margin: 0; padding: 1rem; background: var(--surface); border-radius: 8px; }
    figcaption { margin-bottom: 0.75rem; font-weight: 650; }
    .canvas-box { position: relative; height: 220px; }
    details { margin-top: 0.75rem; font-size: 0.875rem; }
    summary { cursor: pointer; color: var(--muted); }
    table { margin-top: 0.5rem; }
    .limited { max-height: 16rem; overflow-y: auto; }
    .limited thead th { position: sticky; top: 0; background: var(--surface); }

  `,
})
export class ChartCard {
  readonly title = input.required<string>();
  readonly type = input<'line' | 'bar'>('line');
  readonly labels = input.required<string[]>();
  readonly values = input.required<(number | null)[]>();
  readonly valueFormat = input<ValueFormat>('number');
  readonly labelHeader = input('Day');
  readonly valueHeader = input('Value');
    readonly scrollTable = input(true);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart?: Chart;

  constructor() {
    // Redraw whenever the inputs change, for example when a filter is chosen.
    effect(() => this.draw());
    inject(DestroyRef).onDestroy(() => this.chart?.destroy());
  }

  protected format(value: number | null | undefined): string {
    if (value === null || value === undefined) return '–';
    if (this.valueFormat() === 'percent') return `${Math.round(value * 100)}%`;
    if (this.valueFormat() === 'decimal') return value.toFixed(2);
    if (this.valueFormat() === 'integer') return Math.round(value).toString();
    return value.toFixed(1);
  }

  private draw(): void {
    const type = this.type();
    const labels = this.labels();
    const values = this.values();
    const css = getComputedStyle(document.documentElement);
    const color = (name: string) => css.getPropertyValue(name).trim();

    this.chart?.destroy();
    this.chart = new Chart(this.canvas().nativeElement, {
      type,
      data: {
        labels,
        datasets: [
          {
            label: this.title(),
            data: values,
            borderColor: color('--accent'),
            backgroundColor: color('--accent'),
            borderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            spanGaps: true,
            borderRadius: 4,
            maxBarThickness: 36,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (item) => this.format(item.parsed.y) } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: color('--muted') } },
          y: {
            beginAtZero: type === 'bar',
            grid: { color: color('--line') },
            ticks: { color: color('--muted'), callback: (value) => this.format(Number(value)) },
          },
        },
      },
    });
  }
}
