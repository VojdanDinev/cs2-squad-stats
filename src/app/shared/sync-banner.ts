import { Component, inject } from '@angular/core';
import { SquadStore } from '../core/squad-store';

@Component({
  selector: 'app-sync-banner',
  template: `
    <div role="status">
      @if (store.progress(); as p) {
        <label for="sync-progress">
          Syncing {{ p.nickname }} (player {{ p.done + 1 }} of {{ p.total }})…
        </label>
        <progress id="sync-progress" [value]="p.done" [max]="p.total"></progress>
      } @else {
        <span [class.failed]="store.syncFailed()">{{ store.syncMessage() }}</span>
      }
    </div>
    <button type="button" [disabled]="!!store.progress()" (click)="store.sync()">Sync matches</button>
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 0.75rem; }
    div { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; color: var(--muted); }
    progress { accent-color: var(--accent); width: 8rem; }
    .failed { color: var(--bad); }
  `,
})
export class SyncBanner {
  protected readonly store = inject(SquadStore);
}
