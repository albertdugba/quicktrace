import { expect, type Page, test } from '@playwright/test'
import { PORTS } from '../playwright.config'
import { CASES, urlFor } from './cases'

/**
 * The agent loop through the real MCP endpoint: find an issue, start a fix
 * check, load the case's `?fixed` variant in the same tab (what an agent's edit
 * and the reload after it amount to), repeat the action, and read the verdict.
 */
const BASE = `http://localhost:${PORTS.quicktrace}`
const MCP = `${BASE}/__quicktrace/mcp`
// Reports land a few seconds after the gesture: frame batching, source maps, CPU samples.
const REPORT_MS = 3000

let rpcId = 0

async function callTool(name: string, args: Record<string, unknown> = {}): Promise<string> {
  const response = await fetch(MCP, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method: 'tools/call', params: { name, arguments: args } }),
  })
  const body = (await response.json()) as { result: { content: Array<{ text: string }>; isError: boolean } }
  const text = body.result.content[0]!.text

  if (body.result.isError) throw new Error(`${name} failed: ${text}`)

  return text
}

const caseOf = (id: string) => CASES.find((benchCase) => benchCase.id === id)!

async function openCase(page: Page, id: string, fixed = false): Promise<void> {
  await page.goto(`${BASE}${urlFor(caseOf(id), fixed)}`, { waitUntil: 'load' })
  await page.waitForTimeout(300)
}

/** The id of the case's issue of this kind, as the page's store holds it. */
async function issueId(page: Page, kind: string): Promise<string> {
  const id = await page.evaluate((wanted) => {
    const store = (window as unknown as { __QUICKTRACE__: { store: { list(): Array<{ id: string; kind: string }> } } })
      .__QUICKTRACE__.store
    return store.list().find((issue) => issue.kind === wanted)?.id
  }, kind)
  expect(id, `a ${kind} issue`).toBeTruthy()
  return id!
}

async function reproduce(page: Page, id: string, fixed: boolean): Promise<string> {
  await openCase(page, id, fixed)
  await caseOf(id).scenario(page)
  await page.waitForTimeout(REPORT_MS)

  return issueId(page, caseOf(id).kinds[0]!)
}

test.describe('agent loop over MCP', () => {
  test('lists the issues measured on the open tab', async ({ page }) => {
    const id = await reproduce(page, 'checkout', false)
    expect(await callTool('list_issues')).toContain(id)
  })

  test('confirms a fixed click handler with the value measured after the fix', async ({ page }) => {
    const id = await reproduce(page, 'checkout', false)

    expect(await callTool('verify_fix', { id })).toContain('click button "Calculate total" again')
    await openCase(page, 'checkout', true)
    await page.getByRole('button', { name: 'Calculate total' }).click()
    expect(await callTool('wait_for_fix_check', { id, timeoutSeconds: 20 })).toMatch(/^Fixed: \d+ms → \d+ms/)
  })

  test('reports a click handler that is still slow after the edit', async ({ page }) => {
    const id = await reproduce(page, 'checkout', false)

    await callTool('verify_fix', { id })
    await openCase(page, 'checkout', false)
    await page.getByRole('button', { name: 'Calculate total' }).click()
    expect(await callTool('wait_for_fix_check', { id, timeoutSeconds: 20 })).toMatch(/^Still over budget/)
  })

  test('confirms a fixed layout thrash once the click no longer causes it', async ({ page }) => {
    const id = await reproduce(page, 'reflow', false)

    expect(await callTool('verify_fix', { id })).toContain('click button "Equalize heights" again')
    await openCase(page, 'reflow', true)
    await page.getByRole('button', { name: 'Equalize heights' }).click()
    expect(await callTool('wait_for_fix_check', { id, timeoutSeconds: 20 })).toMatch(/^Fixed/)
  })

  test('does not call a layout thrash fixed when the click still causes it', async ({ page }) => {
    const id = await reproduce(page, 'reflow', false)

    await callTool('verify_fix', { id })
    await openCase(page, 'reflow', false)
    await page.getByRole('button', { name: 'Equalize heights' }).click()
    expect(await callTool('wait_for_fix_check', { id, timeoutSeconds: 20 })).toMatch(/^Still over budget/)
  })

  test('confirms a fixed poll that blocked the page while it loaded, after a reload', async ({ page }) => {
    const id = await reproduce(page, 'poller', false)

    await callTool('verify_fix', { id })
    await openCase(page, 'poller', true)
    expect(await callTool('wait_for_fix_check', { id, timeoutSeconds: 20 })).toMatch(/^Fixed/)
  })

  test('confirms a fixed late paint after a reload', async ({ page }) => {
    const id = await reproduce(page, 'landing', false)

    expect(await callTool('verify_fix', { id })).toContain('Reload /')
    await openCase(page, 'landing', true)
    expect(await callTool('wait_for_fix_check', { id, timeoutSeconds: 30 })).toMatch(/^Fixed/)
  })

  test('still verifies an issue when the edit reloaded the page first', async ({ page }) => {
    const id = await reproduce(page, 'checkout', false)

    await openCase(page, 'checkout', true)
    expect(await callTool('list_issues')).toContain(id)
    expect(await callTool('verify_fix', { id })).toContain('click button "Calculate total" again')
    await page.getByRole('button', { name: 'Calculate total' }).click()
    expect(await callTool('wait_for_fix_check', { id, timeoutSeconds: 20 })).toMatch(/^Fixed: \d+ms → \d+ms/)
  })

  test('does not call a click fixed when it now throws', async ({ page }) => {
    const id = await reproduce(page, 'checkout', false)

    await callTool('verify_fix', { id })
    await openCase(page, 'checkout', true)
    await page.evaluate(() => {
      document.addEventListener('click', () => {
        throw new Error('total is not defined')
      })
    })
    await page.getByRole('button', { name: 'Calculate total' }).click()
    expect(await callTool('wait_for_fix_check', { id, timeoutSeconds: 20 })).toMatch(
      /^Can't confirm the fix: .*total is not defined/,
    )
  })

  test('does not call a late paint fixed when the app no longer loads', async ({ page }) => {
    const id = await reproduce(page, 'landing', false)

    await callTool('verify_fix', { id })
    await page.route('**/src/main.*', (route) => route.fulfill({ status: 500 }))
    await openCase(page, 'landing', true)
    expect(await callTool('wait_for_fix_check', { id, timeoutSeconds: 30 })).toMatch(/^Can't confirm the fix/)
  })

  test('refuses requests from other sites', async () => {
    const response = await fetch(MCP, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://example.com' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    })
    expect(response.status).toBe(403)
  })
})
