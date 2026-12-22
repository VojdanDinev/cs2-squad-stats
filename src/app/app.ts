import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <header>
      <div class="bar">
        <a class="brand" routerLink="/squad">CS2 Squad Stats</a>
        <nav aria-label="Main">
          <a routerLink="/squad" routerLinkActive="active" ariaCurrentWhenActive="page">Squad</a>
          <a routerLink="/synergy" routerLinkActive="active" ariaCurrentWhenActive="page">Synergy</a>
        </nav>
      </div>
    </header>
    <main><router-outlet /></main>
  `,
  styles: `
    header { border-bottom: 1px solid var(--line); }
    .bar, main { max-width: 64rem; margin: 0 auto; padding: 1rem 1.25rem; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1.5rem; }
    .brand { color: var(--text); font-weight: 650; text-decoration: none; }
    nav { display: flex; gap: 1rem; }
    nav a { color: var(--muted); text-decoration: none; padding-block: 0.25rem; border-bottom: 2px solid transparent; }
    nav a:hover { color: var(--text); }
    nav a.active { color: var(--text); border-bottom-color: var(--accent); }
    main { padding-block: 2rem 4rem; }
  `,
})
export class App {}
