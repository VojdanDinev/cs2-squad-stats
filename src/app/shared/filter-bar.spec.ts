import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SquadStore } from '../core/squad-store';
import { Filters, NO_FILTERS } from '../core/stats';
import { FilterBar } from './filter-bar';

/** Shows the filter bar with a fake store, so the test needs no database. */
async function setup(start: Filters = NO_FILTERS) {
  const filters = signal(start);
  const store = {
    filters,
    maps: signal(['de_mirage', 'de_nuke']),
    filteredRows: signal([]),
    setFilters: vi.fn((changes: Partial<Filters>) => filters.update((f) => ({ ...f, ...changes }))),
    clearFilters: vi.fn(() => filters.set(NO_FILTERS)),
  };

  TestBed.configureTestingModule({
    imports: [FilterBar],
    providers: [{ provide: SquadStore, useValue: store }],
  });

  const fixture = TestBed.createComponent(FilterBar);
  await fixture.whenStable();

  return { fixture, store, element: fixture.nativeElement as HTMLElement };
}

describe('FilterBar', () => {
  it('sends the chosen map to the store', async () => {
    const { store, element } = await setup();
    const mapSelect = element.querySelectorAll('select')[0];

    mapSelect.value = 'de_nuke';
    mapSelect.dispatchEvent(new Event('change'));

    expect(store.setFilters).toHaveBeenCalledWith({ map: 'de_nuke' });
  });

  it('only lets you clear filters when a filter is set', async () => {
    const { fixture, store, element } = await setup();
    const clear = element.querySelector<HTMLButtonElement>('button.clear')!;

    expect(clear.disabled).toBe(true);

    store.setFilters({ minSquad: 3 });
    await fixture.whenStable();

    expect(clear.disabled).toBe(false);

    clear.click();

    expect(store.clearFilters).toHaveBeenCalled();
  });
});