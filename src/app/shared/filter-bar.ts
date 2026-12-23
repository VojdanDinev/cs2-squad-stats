import { Component, computed, inject } from '@angular/core';
import { SquadStore } from '../core/squad-store';
import { MapNamePipe } from './map-name-pipe';

/** Filters for date, map and squad size. Changing one updates every page. */
@Component({
  selector: 'app-filter-bar',
  imports: [MapNamePipe],
  template: `
    <div class="controls" role="group" aria-label="Filter matches">
      <label>
        From
        <input type="date" [value]="store.filters().from ?? ''" (change)="setDate('from', $event)" />
      </label>
      <label>
        To
        <input type="date" [value]="store.filters().to ?? ''" (change)="setDate('to', $event)" />
      </label>
      <label>
        Map
        <select (change)="setMap($event)">
          <option value="" [selected]="!store.filters().map">All maps</option>
          @for (map of store.maps(); track map) {
            <option [value]="map" [selected]="store.filters().map === map">{{ map | mapName }}</option>
          }
        </select>
      </label>
      <label>
        How many of us
        <select (change)="setMinSquad($event)">
          @for (option of squadOptions; track option.value) {
            <option [value]="option.value" [selected]="store.filters().minSquad === option.value">
              {{ option.label }}
            </option>
          }
        </select>
      </label>
      <button type="button" class="clear" [disabled]="!active()" (click)="store.clearFilters()">
        Clear filters
      </button>
    </div>
    <p class="count" role="status">
      {{ matchCount() }} {{ matchCount() === 1 ? 'match' : 'matches' }}{{ active() ? ' with these filters' : '' }}
    </p>
  `,
  styles: `
    :host { display: block; margin-bottom: 1.5rem; }
    .controls { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.75rem 1rem; }
    label { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.875rem; color: var(--muted); }
    input, select {
      min-width: 0; height: 2.5rem; padding: 0 0.6rem; border: 1px solid #77838f; border-radius: 6px;
      background: var(--bg); color: var(--text); font: inherit;
    }
    .clear { background: transparent; color: var(--text); border: 1px solid var(--line); }
    .count { margin: 0.6rem 0 0; font-size: 0.875rem; color: var(--muted); }
  `,
})
export class FilterBar {
  protected readonly store = inject(SquadStore);

  protected readonly squadOptions = [
    { value: 1, label: 'Any' },
    { value: 2, label: '2 or more' },
    { value: 3, label: '3 or more' },
    { value: 4, label: '4 or more' },
    { value: 5, label: 'Full 5-stack' },
  ];

  /** True when any filter is set, so "Clear filters" can be used. */
  protected readonly active = computed(() => {
    const f = this.store.filters();
    return !!(f.from || f.to || f.map || f.minSquad > 1);
  });

  /** Number of different matches left after filtering. */
  protected readonly matchCount = computed(
    () => new Set(this.store.filteredRows().map((row) => row.match_id)).size,
  );

  protected setDate(field: 'from' | 'to', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.store.setFilters({ [field]: value || null });
  }

  protected setMap(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.store.setFilters({ map: value || null });
  }

  protected setMinSquad(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    this.store.setFilters({ minSquad: value });
  }
}
