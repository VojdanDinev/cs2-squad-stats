import { Component, inject, signal } from '@angular/core';
import { SquadStore } from '../core/squad-store';

@Component({
  selector: 'app-add-player',
  template: `
    <form (submit)="submit($event, nickname)">
      <label for="nickname">FACEIT nickname</label>
      <div>
        <input
          #nickname
          id="nickname"
          autocomplete="off"
          spellcheck="false"
          required
          [attr.aria-invalid]="!!error()"
          aria-describedby="nickname-error"
        />
        <button type="submit" [disabled]="busy()">{{ busy() ? 'Adding…' : 'Add player' }}</button>
      </div>
      <p id="nickname-error" role="alert">{{ error() }}</p>
    </form>
  `,
  styles: `
    label { display: block; margin-bottom: 0.35rem; color: var(--muted); }
    div { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    p { margin: 0.4rem 0 0; min-height: 1.5em; color: var(--bad); }
  `,
})
export class AddPlayer {
  private readonly store = inject(SquadStore);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected async submit(event: Event, field: HTMLInputElement): Promise<void> {
    event.preventDefault();
    const nickname = field.value.trim();
    if (!nickname || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.store.add(nickname);
      field.value = '';
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Could not add this player.');
    } finally {
      this.busy.set(false);
    }
  }
}
