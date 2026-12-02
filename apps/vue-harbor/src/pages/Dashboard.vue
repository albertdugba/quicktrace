<script setup lang="ts">
import { onMounted, ref } from 'vue'

// Bug: a notice arrives after the page painted and pushes everything down.
const notice = ref(false)
onMounted(() => setTimeout(() => (notice.value = true), 900))
</script>

<template>
  <h1>Good morning</h1>
  <p class="sub">Shipping across all terminals today.</p>
  <div v-if="notice" class="banner">Customs systems are degraded at Terminal 4. Expect delays of up to 3 hours.</div>
  <div class="cards">
    <div class="card">Vessels in port<b>42</b></div>
    <div class="card">Containers moved<b>18,240</b></div>
    <div class="card">On-time departures<b>91%</b></div>
  </div>
  <!-- Bug: a 1600×800, 3MB image shown at 420×210 -->
  <img class="hero" src="/harbor-hero.png" alt="Harbor at dawn" />
  <div class="cards">
    <div
      v-for="t in ['Arrivals', 'Departures', 'Delays', 'Inspections', 'Crane uptime', 'Yard fill']"
      :key="t"
      class="card"
    >
      {{ t }}<b>—</b>
    </div>
  </div>
</template>
