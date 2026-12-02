import { Component, computed, signal } from '@angular/core'

interface Order {
  id: number
  customer: string
  depot: string
  weight: number
  value: number
}

const depots = ['Accra', 'Kumasi', 'Tamale', 'Takoradi', 'Cape Coast', 'Ho', 'Tema']
const ORDERS: Order[] = Array.from({ length: 6000 }, (_, i) => ({
  id: 200000 + i,
  customer: `Customer ${i.toString(36).toUpperCase()}`,
  depot: depots[i % depots.length]!,
  weight: 300 + ((i * 41) % 8000),
  value: 900 + ((i * 7919) % 180000),
}))

/** Bug: scores every order with a needlessly expensive fuzzy match, on every keystroke. */
function score(order: Order, q: string): number {
  let s = 0
  const hay = `${order.customer} ${order.depot} ${order.id}`.toLowerCase()
  for (let round = 0; round < 700; round++) {
    for (let i = 0; i < hay.length; i++) if (hay.charCodeAt(i) === q.charCodeAt(i % q.length)) s++
  }
  return s
}

@Component({
  selector: 'app-orders',
  template: `
    <h1>Orders</h1>
    <p class="sub">{{ total }} open orders</p>
    <input
      class="search"
      placeholder="Search orders"
      [value]="query()"
      (input)="query.set($any($event.target).value)"
    />
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Customer</th>
          <th>Depot</th>
          <th>Weight</th>
          <th>Value</th>
        </tr>
      </thead>
      <tbody>
        @for (o of visible(); track o.id) {
          <tr>
            <td>{{ o.id }}</td>
            <td>{{ o.customer }}</td>
            <td>{{ o.depot }}</td>
            <td>{{ o.weight }} kg</td>
            <td>{{ o.value }}</td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class Orders {
  protected readonly total = ORDERS.length.toLocaleString()
  protected readonly query = signal('')
  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase()
    if (!q) return ORDERS.slice(0, 200)
    return ORDERS.map((o) => ({ o, s: score(o, q) }))
      .filter((x) => x.s > 0 && `${x.o.customer} ${x.o.depot}`.toLowerCase().includes(q))
      .sort((a, b) => b.s - a.s)
      .slice(0, 200)
      .map((x) => x.o)
  })
}
