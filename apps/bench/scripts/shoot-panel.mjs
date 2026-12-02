/** Screenshots of the Quicktrace panel in the CRM demo (run the CRM dev server first). */
import { chromium } from '@playwright/test'

const out = process.argv[2] ?? 'results/panel'
await import('node:fs').then((fs) => fs.mkdirSync(out, { recursive: true }))
const browser = await chromium.launch({ channel: 'chromium' })
for (const scheme of ['light', 'dark']) {
  for (const [label, w] of [
    ['wide', 760],
    ['narrow', 400],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, colorScheme: scheme })
    await ctx.addInitScript(
      ([w, scheme]) => {
        localStorage.setItem('quicktrace:ui', JSON.stringify({ corner: 'bottom-left', size: { w, h: 520 } }))
        localStorage.setItem('relay-theme', scheme)
      },
      [w, scheme],
    )
    const page = await ctx.newPage()
    await page.goto('http://localhost:5201/deals')
    await page.waitForTimeout(1500)
    // Two drags: the first arms exact-line capture, the second records it.
    for (let i = 0; i < 2; i++) {
      const cards = page.locator('.deal-card')
      await cards.nth(0).dragTo(cards.nth(6))
      await page.waitForTimeout(1200)
    }
    await page.waitForTimeout(2500)
    await page.locator('.qt-mascot-btn').click()
    await page.waitForTimeout(600)
    if (label === 'wide') {
      await ((await page.locator('.qt-node').filter({ hasText: 'dropIndex' }).count())
        ? page.locator('.qt-node').filter({ hasText: 'dropIndex' }).first()
        : page.locator('.qt-node').first()
      ).click()
      await page.waitForTimeout(700)
      await page.locator('.qt-panel').screenshot({ path: `${out}/panel-${label}-${scheme}.png` })
    } else {
      await page.locator('.qt-panel').screenshot({ path: `${out}/panel-${label}-list-${scheme}.png` })
      await ((await page.locator('.qt-node').filter({ hasText: 'dropIndex' }).count())
        ? page.locator('.qt-node').filter({ hasText: 'dropIndex' }).first()
        : page.locator('.qt-node').first()
      ).click()
      await page.waitForTimeout(700)
      await page.locator('.qt-panel').screenshot({ path: `${out}/panel-${label}-detail-${scheme}.png` })
    }
    await ctx.close()
  }
}
await browser.close()
