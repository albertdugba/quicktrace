<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const throughput = ref(0)
const raw = 'teu,port,dwell\n'.repeat(5000)

/** Bug: recomputes a checksum over the whole feed every second, blocking the main thread. */
function crunch(feed: string): number {
  let sum = 0
  for (let i = 0; i < 25_000_000; i++) sum = (sum + feed.charCodeAt(i % feed.length) * i) % 1_000_003
  return sum
}

let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => (timer = setInterval(() => (throughput.value = crunch(raw)), 1000)))
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <h1>Analytics</h1>
  <p class="sub">Live throughput, refreshed every second.</p>
  <div class="card">
    Checksum<b>{{ throughput }}</b>
  </div>
</template>
