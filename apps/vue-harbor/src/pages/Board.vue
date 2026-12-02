<script setup lang="ts">
import { ref } from 'vue'

const grid = ref<HTMLElement | null>(null)
const words = 'crane berth quay vessel cargo reefer manifest lashing'.split(' ')
const tiles = Array.from({ length: 900 }, (_, i) => `${words.slice(0, 2 + (i % 7)).join(' ')} #${i}`)

/** Bug: writes a style, then reads layout, for every tile: one forced layout per tile. */
function arrange() {
  let tallest = 0
  for (const tile of Array.from(grid.value!.children) as HTMLElement[]) {
    tile.style.height = ''
    tallest = Math.max(tallest, tile.offsetHeight)
    tile.style.height = `${tallest}px`
  }
}
</script>

<template>
  <h1>Berth board</h1>
  <p class="sub">Every vessel slot this week.</p>
  <button class="primary" @click="arrange">Arrange tiles</button>
  <div ref="grid" class="board">
    <div v-for="t in tiles" :key="t" class="tile">{{ t }}</div>
  </div>
</template>
