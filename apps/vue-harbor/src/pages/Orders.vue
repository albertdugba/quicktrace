<script setup lang="ts">
import { computed, ref } from 'vue'

interface Order {
  id: number
  customer: string
  port: string
  weight: number
  value: number
}
const ports = ['Rotterdam', 'Singapore', 'Shanghai', 'Antwerp', 'Hamburg', 'Busan', 'Tema']
const orders: Order[] = Array.from({ length: 6000 }, (_, i) => ({
  id: 100000 + i,
  customer: `Customer ${i.toString(36).toUpperCase()}`,
  port: ports[i % ports.length]!,
  weight: 400 + ((i * 37) % 9000),
  value: 1000 + ((i * 7919) % 250000),
}))

const query = ref('')

/** Bug: scores every order with a needlessly expensive fuzzy match, on every keystroke. */
function score(order: Order, q: string): number {
  let s = 0
  const hay = `${order.customer} ${order.port} ${order.id}`.toLowerCase()
  for (let round = 0; round < 700; round++) {
    for (let i = 0; i < hay.length; i++) if (hay.charCodeAt(i) === q.charCodeAt(i % q.length)) s++
  }
  return s
}

const visible = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return orders.slice(0, 200)
  return orders
    .map((o) => ({ o, s: score(o, q) }))
    .filter((x) => x.s > 0 && `${x.o.customer} ${x.o.port}`.toLowerCase().includes(q))
    .sort((a, b) => b.s - a.s)
    .slice(0, 200)
    .map((x) => x.o)
})
</script>

<template>
  <h1>Orders</h1>
  <p class="sub">{{ orders.length.toLocaleString() }} open orders</p>
  <input v-model="query" class="search" placeholder="Search orders" />
  <table>
    <thead>
      <tr>
        <th>ID</th>
        <th>Customer</th>
        <th>Port</th>
        <th>Weight</th>
        <th>Value</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="o in visible" :key="o.id">
        <td>{{ o.id }}</td>
        <td>{{ o.customer }}</td>
        <td>{{ o.port }}</td>
        <td>{{ o.weight }} kg</td>
        <td>${{ o.value.toLocaleString() }}</td>
      </tr>
    </tbody>
  </table>
</template>
