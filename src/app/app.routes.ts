import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'squad' },
  {
    path: 'squad',
    title: 'Squad | CS2 Squad Stats',
    loadComponent: () => import('./pages/squad-page').then((m) => m.SquadPage),
  },
  {
    path: 'synergy',
    title: 'Synergy | CS2 Squad Stats',
    loadComponent: () => import('./pages/synergy-page').then((m) => m.SynergyPage),
  },
  {
    path: 'players/:id',
    title: 'Player | CS2 Squad Stats',
    loadComponent: () => import('./pages/player-page').then((m) => m.PlayerPage),
  },
  {
    path: 'matches/:id',
    title: 'Match | CS2 Squad Stats',
    loadComponent: () => import('./pages/match-page').then((m) => m.MatchPage),
  },
  {
    path: '**',
    title: 'Not found | CS2 Squad Stats',
    loadComponent: () => import('./pages/not-found-page').then((m) => m.NotFoundPage),
  },
];
