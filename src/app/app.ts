import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: `
    <header><a routerLink="/squad">CS2 Squad Stats</a></header>
    <main><router-outlet /></main>
  `,
  styles: `
    header { border-bottom: 1px solid var(--line); }
    header a, main { display: block; max-width: 64rem; margin: 0 auto; padding: 1rem 1.25rem; }
    header a { color: var(--text); font-weight: 650; text-decoration: none; }
    main { padding-block: 2rem 4rem; }
  `,
})
export class App {}
