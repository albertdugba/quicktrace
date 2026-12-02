import { Component, type OnDestroy, type OnInit, signal } from '@angular/core'

const FEED = 'truck,depot,dwell\n'.repeat(5000)

/** Bug: recomputes a checksum over the whole feed every second, blocking the main thread. */
function crunch(feed: string): number {
  let sum = 0
  for (let i = 0; i < 25_000_000; i++) sum = (sum + feed.charCodeAt(i % feed.length) * i) % 1_000_003
  return sum
}

@Component({
  selector: 'app-analytics',
  template: `
    <h1>Analytics</h1>
    <p class="sub">Live throughput, refreshed every second.</p>
    <div class="card">
      Checksum<b>{{ checksum() }}</b>
    </div>
  `,
})
export class Analytics implements OnInit, OnDestroy {
  protected readonly checksum = signal(0)
  private timer?: ReturnType<typeof setInterval>

  ngOnInit() {
    this.timer = setInterval(() => this.checksum.set(crunch(FEED)), 1000)
  }

  ngOnDestroy() {
    clearInterval(this.timer)
  }
}
