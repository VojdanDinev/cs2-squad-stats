import { Component, input, output } from '@angular/core';

/** Loading, empty and error states look the same on every page. */
@Component({
  selector: 'app-state-message',
  template: `
    <h2>{{ heading() }}</h2>
    @if (detail()) {
      <p>{{ detail() }}</p>
    }
    @if (action()) {
      <button type="button" (click)="acted.emit()">{{ action() }}</button>
    }
  `,
  host: { '[attr.role]': "kind() === 'error' ? 'alert' : 'status'" },
  styles: `
    :host { display: block; padding: 2.5rem 1.25rem; background: var(--surface); border-radius: 8px; }
    h2 { margin: 0; }
    p { margin: 0.4rem 0 0; color: var(--muted); max-width: 60ch; }
    button { margin-top: 1rem; }
  `,
})
export class StateMessage {
  readonly kind = input<'info' | 'error'>('info');
  readonly heading = input.required<string>();
  readonly detail = input('');
  readonly action = input('');
  readonly acted = output<void>();
}
