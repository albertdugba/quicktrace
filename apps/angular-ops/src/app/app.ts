import { Component } from '@angular/core'
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router'

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <nav class="nav">
        <div class="brand">Ops</div>
        <a routerLink="/" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }"
          >Dashboard</a
        >
        <a routerLink="/orders" routerLinkActive="on">Orders</a>
        <a routerLink="/board" routerLinkActive="on">Board</a>
        <a routerLink="/analytics" routerLinkActive="on">Analytics</a>
      </nav>
      <main><router-outlet /></main>
    </div>
  `,
})
export class App {}
