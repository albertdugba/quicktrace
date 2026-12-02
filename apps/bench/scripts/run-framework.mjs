/**
 * Drives a framework demo app with real input and prints what Quicktrace found.
 * Usage: node scripts/run-framework.mjs <baseURL> <out-dir> <flow: vue|angular>
 */

import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const [base, out, flow] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chromium' })
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
await ctx.addInitScript(() =>
  localStorage.setItem('quicktrace:ui', JSON.stringify({ corner: 'bottom-right', size: { w: 820, h: 520 } })),
)
const page = await ctx.newPage()
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
await page.goto(base)
await page.waitForTimeout(2500)
const nav = (name) => page.getByRole('link', { name, exact: true }).click()

await nav('Orders')
await page.waitForTimeout(800)
await page.getByPlaceholder(/Search orders/).click()
await page.keyboard.type('tema 4', { delay: 150 })
await page.waitForTimeout(1000)
await nav('Board')
await page.waitForTimeout(800)
for (let i = 0; i < 3; i++) {
  await page.getByRole('button', { name: /Arrange/ }).click()
  await page.waitForTimeout(800)
}
await nav('Analytics')
await page.waitForTimeout(3500)
await page.waitForTimeout(2500)

const result = await page.evaluate(() => {
  const q = window.__QUICKTRACE__
  if (!q) return { error: 'Quicktrace not running' }
  const loc = (i) => {
    const l =
      i.callSite?.source ??
      i.profile?.find((p) => !p.library && p.source)?.source ??
      i.culprit?.source ??
      i.element?.source
    return l ? `${l.file}:${l.line}` : (i.resourceURL?.split('/').pop() ?? '-')
  }
  return {
    annotated: document.querySelectorAll('[data-qt-src]').length,
    routes: q.routes
      .list()
      .map((r) => `${r.route} INP ${Math.round(r.inp)} CLS ${r.cls.toFixed(2)} LCP ${Math.round(r.lcp ?? 0)}`),
    issues: q.store.list().map((i) => ({
      page: i.page,
      kind: i.kind,
      title: i.title,
      comp: i.element?.component ?? i.component ?? '',
      where: loc(i),
      value: i.value,
      sev: i.severity,
    })),
  }
})
writeFileSync(`${out}/${flow}.json`, JSON.stringify(result, null, 1))
console.log(`wrote ${out}/${flow}.json`)
await page.locator('.qt-mascot-btn').click()
await page.waitForTimeout(500)
await page.locator('.qt-routebtn').click()
await page.getByRole('menuitemradio', { name: /All pages/ }).click()
await page.waitForTimeout(300)
await page.locator('.qt-node').first().click()
await page.waitForTimeout(700)
await page.screenshot({ path: `${out}/${flow}-panel.png` })
await browser.close()
