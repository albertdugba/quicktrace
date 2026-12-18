import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Page } from '@playwright/test'
import { metrics, type Raw } from './raw'

/**
 * The answer key. Each planted bug has the issue kind(s) a correct tool
 * should report, the component(s) that are a fair answer, and the source
 * lines marked `@bug` in the file: the line a developer would change.
 */
export interface BenchCase {
  id: string
  title: string
  /** Who would reasonably be expected to catch it. */
  domain: 'react-render' | 'javascript' | 'layout' | 'loading'
  path?: string
  file: string
  kinds: string[]
  components: string[]
  /** For network issues, the resource is the location. */
  resource?: string
  scenario: (page: Page) => Promise<void>
  metric: { name: string; unit: string; read: (raw: Raw) => number }
  /** The bug is in updates: issues about the first render don't count as finding it. */
  updateOnly?: boolean
}

const wait = (delay: number) => (page: Page) => page.waitForTimeout(delay)

export const CASES: BenchCase[] = [
  {
    id: 'reflow',
    title: 'Layout thrashing in a click handler',
    domain: 'layout',
    file: 'src/cases/Reflow.tsx',
    kinds: ['forced-reflow'],
    components: ['Reflow'],
    scenario: async (page) => {
      for (let item = 0; item < 3; item++) {
        await page.getByRole('button', { name: 'Equalize heights' }).click()
        await page.waitForTimeout(700)
      }
    },
    metric: { name: 'Worst interaction', unit: 'ms', read: metrics.worstInteraction },
  },
  {
    id: 'checkout',
    title: 'Heavy plain-JS work in a click handler',
    domain: 'javascript',
    file: 'src/lib/pricing.ts',
    kinds: ['slow-interaction', 'long-frame'],
    components: ['Checkout'],
    scenario: async (page) => {
      for (let item = 0; item < 2; item++) {
        await page.getByRole('button', { name: 'Calculate total' }).click()
        await page.waitForTimeout(700)
      }
    },
    metric: { name: 'Worst interaction', unit: 'ms', read: metrics.worstInteraction },
  },
  {
    id: 'search',
    title: 'Context update re-renders 10,000 rows per keystroke',
    updateOnly: true,
    domain: 'react-render',
    file: 'src/cases/Search.tsx',
    kinds: ['slow-interaction', 'slow-render'],
    components: ['Row', 'Search'],
    scenario: async (page) => {
      await page.getByPlaceholder('Search people').click()
      await page.keyboard.type('person-1', { delay: 120 })
    },
    metric: { name: 'Worst interaction', unit: 'ms', read: metrics.worstInteraction },
  },
  {
    id: 'dashboard',
    title: 'O(n²) computation inside render',
    updateOnly: true,
    domain: 'react-render',
    file: 'src/cases/Dashboard.tsx',
    kinds: ['slow-interaction', 'slow-render'],
    components: ['Chart'],
    scenario: async (page) => {
      for (let item = 0; item < 3; item++) {
        await page.getByRole('button', { name: 'Toggle chart theme' }).click()
        await page.waitForTimeout(700)
      }
    },
    metric: { name: 'Worst interaction', unit: 'ms', read: metrics.worstInteraction },
  },
  {
    id: 'ticker',
    title: 'Clock state re-renders a 4,500-cell grid 4×/s',
    updateOnly: true,
    domain: 'react-render',
    file: 'src/cases/Ticker.tsx',
    kinds: ['slow-render', 'long-frame'],
    components: ['BuggyTicker', 'Cell'],
    scenario: wait(3500),
    metric: { name: 'Main-thread blocking (3.5s)', unit: 'ms', read: metrics.blockingTime },
  },
  {
    id: 'news',
    title: 'Banner injected above content after load',
    domain: 'layout',
    file: 'src/cases/News.tsx',
    kinds: ['layout-shift'],
    components: ['News', 'Promo'],
    scenario: wait(2500),
    metric: { name: 'CLS', unit: '', read: metrics.cls },
  },
  {
    id: 'gallery',
    title: '2400×1600 image shown at 240×160',
    domain: 'loading',
    file: 'src/cases/Gallery.tsx',
    kinds: ['oversized-image'],
    components: ['Gallery'],
    scenario: wait(2000),
    metric: { name: 'Decoded / shown pixels', unit: '×', read: metrics.imageRatio },
  },
  {
    id: 'hero',
    title: '2.9 MB uncompressed hero image',
    domain: 'loading',
    file: 'src/cases/Hero.tsx',
    kinds: ['heavy-resource'],
    components: ['Hero'],
    resource: 'hero-noise.png',
    scenario: wait(2500),
    metric: { name: 'Image bytes', unit: 'B', read: metrics.imageBytes },
  },
  {
    id: 'landing',
    title: 'Main content rendered 3s late',
    domain: 'loading',
    file: 'src/cases/Landing.tsx',
    kinds: ['slow-lcp'],
    components: ['Landing'],
    scenario: wait(5000),
    metric: { name: 'LCP', unit: 'ms', read: metrics.lcp },
  },
  {
    id: 'poller',
    title: 'Background poll blocks the main thread every second',
    domain: 'javascript',
    file: 'src/cases/Poller.tsx',
    kinds: ['long-frame'],
    components: ['Poller'],
    scenario: wait(3500),
    metric: { name: 'Main-thread blocking (3.5s)', unit: 'ms', read: metrics.blockingTime },
  },
  {
    id: 'blocking',
    title: 'Slow render-blocking stylesheet',
    domain: 'loading',
    path: '/blocking.html',
    file: 'blocking.html',
    kinds: ['render-blocking'],
    components: [],
    resource: 'slow.css',
    scenario: wait(2500),
    metric: { name: 'First contentful paint', unit: 'ms', read: metrics.fcp },
  },
]

export const CONTROL = {
  id: 'clean',
  scenario: async (page: Page) => {
    await page.getByRole('button', { name: /details/ }).click()
    await page.getByPlaceholder('Your name').click()
    await page.keyboard.type('Ada', { delay: 120 })
    await page.getByRole('button', { name: /details/ }).click()
    await page.waitForTimeout(1500)
  },
}

/** Lines marked `@bug` in a case's file. */
export function bugLines(file: string): number[] {
  const text = readFileSync(resolve(import.meta.dirname, '..', file), 'utf8')
  return text.split('\n').flatMap((line, item) => (line.includes('@bug') ? [item + 1] : []))
}

interface CaseLocation {
  id: string
  path?: string
}

export function urlFor(benchCase: CaseLocation, fixed = false): string {
  const path = benchCase.path === '/blocking.html' && fixed ? '/unblocked.html' : (benchCase.path ?? '/')
  return `${path}?case=${benchCase.id}${fixed ? '&fixed' : ''}`
}
