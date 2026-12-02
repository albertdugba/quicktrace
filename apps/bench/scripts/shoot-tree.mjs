/** Screenshots of the issue tree in the CRM demo, grouped by kind and by component. */

import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const out = process.argv[2] ?? 'results/panel'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chromium' })
for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, colorScheme: scheme })
  await ctx.addInitScript((scheme) => {
    localStorage.setItem('quicktrace:ui', JSON.stringify({ corner: 'bottom-left', size: { w: 780, h: 480 } }))
    localStorage.setItem('quicktrace:groupBy', 'kind')
    localStorage.setItem('relay-theme', scheme)
  }, scheme)
  const page = await ctx.newPage()
  await page.goto('http://localhost:5201/')
  await page.waitForTimeout(1200)
  await page.getByRole('link', { name: 'Inbox' }).click()
  await page.waitForTimeout(800)
  for (const m of await page
    .locator('button.mail')
    .all()
    .then((l) => l.slice(1, 3))) {
    await m.click()
    await page.waitForTimeout(400)
  }
  await page.getByRole('link', { name: 'Dashboard' }).click()
  await page.waitForTimeout(3000)
  await page.locator('.qt-mascot-btn').click()
  await page.waitForTimeout(600)
  await page.locator('.qt-routebtn').click()
  await page.getByRole('menuitemradio', { name: /All pages/ }).click()
  await page.waitForTimeout(300)
  await page.locator('.qt-node').first().click()
  await page.waitForTimeout(600)
  await page.locator('.qt-panel').screenshot({ path: `${out}/tree-kind-${scheme}.png` })
  await page.getByRole('radio', { name: 'Component' }).click()
  await page.waitForTimeout(500)
  await page.locator('.qt-panel').screenshot({ path: `${out}/tree-component-${scheme}.png` })
  await ctx.close()
}
await browser.close()
