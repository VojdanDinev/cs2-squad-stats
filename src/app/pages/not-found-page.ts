import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  template: `
    <h1>Page not found</h1>
    <p>There's nothing at this address. <a routerLink="/squad">Go to the squad</a></p>
  `,
})
export class NotFoundPage {}
