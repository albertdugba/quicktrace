import { Component, type OnInit, signal } from '@angular/core'

@Component({
  selector: 'app-dashboard',
  template: `
    <h1>Fleet overview</h1>
    <p class="sub">Every truck, every depot, right now.</p>
    @if (notice()) {
      <div class="banner">
        Route 12 is closed for resurfacing. Expect diversions through Depot C.
      </div>
    }
    <div class="cards">
      <div class="card">Trucks on the road<b>318</b></div>
      <div class="card">Deliveries today<b>4,912</b></div>
      <div class="card">On-time rate<b>94%</b></div>
    </div>
    <img class="hero" src="/fleet-hero.png" alt="Depot at sunrise" />
    <div class="cards">
      @for (t of tiles; track t) {
        <div class="card">{{ t }}<b>—</b></div>
      }
    </div>
  `,
})
export class Dashboard implements OnInit {
  // Bug: a notice arrives after the page painted and pushes everything down.
  protected readonly notice = signal(false)
  protected readonly tiles = ['Fuel', 'Idle time', 'Breakdowns', 'Driver hours', 'Tolls', 'CO₂']

  ngOnInit() {
    setTimeout(() => this.notice.set(true), 900)
  }
}
