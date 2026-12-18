import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'
import { PORTS } from '../playwright.config'
import { CASES } from './cases'

/** Screenshots of the "What happened" story for each issue kind, light and dark. */
const SHOTS = resolve(import.meta.dirname, '..', 'results', 'stories')
const PICK: Array<[caseId: string, row: RegExp]> = [
  ['checkout', /^Slow interaction/],
  ['poller', /^Long frame/],
  ['dashboard', /^Slow render/],
  ['search', /^Slow render/],
  ['reflow', /^Forced reflow/],
  ['news', /^Layout shift/],
  ['gallery', /^Oversized image/],
  ['hero', /^Heavy/],
  ['landing', /largest paint/i],
  ['blocking', /^Render-blocking/],
]

test.skip(!process.env.STORIES, 'run with STORIES=1')

for (const scheme of ['light', 'dark'] as const) {
  for (const [id, row] of PICK) {
    test(`${id} ${scheme}`, async ({ page }) => {
      mkdirSync(SHOTS, { recursive: true })
      const benchCase = CASES.find((candidate) => candidate.id === id)!

      await page.setViewportSize({ width: 1280, height: 1000 })
      await page.addInitScript(() => localStorage.setItem('quicktrace:groupBy', 'kind'))
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto(`http://localhost:${PORTS.quicktrace}${benchCase.path ?? '/'}?case=${id}`)
      await page.waitForTimeout(300)
      await benchCase.scenario(page)
      await page.waitForTimeout(3000)
      await page.locator('.qt-mascot-btn').click()
      await page.waitForTimeout(500)
      const groups = page.locator('[role="group"]').filter({ has: page.locator('.qt-group', { hasText: row }) })
      const rows = groups.locator('.qt-node')
      // For renders, the update (not the first render) is the story worth showing.
      const rowCount = await rows.count()

      expect(rowCount).toBeGreaterThan(0)
      // Prefer an update over the first render: that's the story worth showing.
      for (let item = rowCount - 1; item >= 0; item--) {
        await rows.nth(item).click()
        await page.waitForTimeout(900)
        if (!/^Initial render/.test((await page.locator('.qt-ititle h3').textContent()) ?? '') || item === 0) break
      }
      await page.locator('.qt-story').screenshot({ path: resolve(SHOTS, `${id}-${scheme}.png`) })
      if (id === 'checkout') await page.locator('.qt-panel').screenshot({ path: resolve(SHOTS, `panel-${scheme}.png`) })
    })
  }
}
