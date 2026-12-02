import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { type Browser, test } from '@playwright/test'
import { PORTS } from '../playwright.config'
import { type BenchCase, bugLines, CASES, CONTROL, urlFor } from './cases'
import { RAW_RECORDER, type Raw } from './raw'
import { writeReport } from './report'

/** The slice of window.__QUICKTRACE__ the benchmark reads. */
interface QuicktraceGlobal {
  store: { list(): unknown[] }
  routes: {
    current(): string
    get(route: string): { inp: number; cls: number; lcp?: number; interactions: number } | undefined
  }
}

interface ReactScanFiber {
  selfTime?: number
  renderCount?: number
}

interface ReactScanEvent {
  kind: string
  data?: {
    meta?: {
      latency?: number
      fiberRenders?: Record<string, ReactScanFiber>
      detailedTiming?: { fiberRenders?: Record<string, ReactScanFiber>; componentPath?: string[] }
    }
  }
}

interface ReactScanRender {
  time: number
  count?: number
  unnecessary?: number
}

/** Hooks the react-scan harness exposes on the page. */
interface ReactScanGlobals {
  __RS_EVENTS__?: () => ReactScanEvent[]
  __RS_RENDERS__?: Map<string, ReactScanRender>
}

type Tool = keyof typeof PORTS
const OUT = resolve(import.meta.dirname, '..', 'results')
const SETTLE_MS = 3000
const REPEATS = Number(process.env.BENCH_REPEATS ?? 3)
const PHASES = (process.env.BENCH_PHASES ?? 'detect,fix,overhead').split(',')

export interface Run {
  tool: Tool
  caseId: string
  fixed: boolean
  raw: Raw
  qt?: { issues: QtIssue[]; route?: { inp: number; cls: number; lcp?: number; interactions: number } }
  rs?: { events: RsEvent[]; renders: Array<{ name: string; count: number; time: number; unnecessary: number }> }
}
export type QtIssue = Record<string, unknown> & { kind: string; title: string; value: number }
export interface RsEvent {
  kind: string
  latency: number
  path: string[]
  top: Array<{ name: string; self: number; count: number }>
}

async function run(
  browser: Browser,
  tool: Tool,
  c: { id: string; path?: string; scenario: BenchCase['scenario'] },
  fixed: boolean,
  shot?: string,
): Promise<Run> {
  const context = await browser.newContext()
  await context.addInitScript(RAW_RECORDER)
  const page = await context.newPage()
  await page.goto(`http://localhost:${PORTS[tool]}${urlFor(c, fixed)}`, { waitUntil: 'load' })
  await page.waitForTimeout(300)
  await c.scenario(page)
  await page.waitForTimeout(SETTLE_MS)

  const raw = (await page.evaluate(() => {
    const r = (window as unknown as { __RAW__: Raw }).__RAW__
    const images = [...document.images].map((img) => ({
      src: img.currentSrc,
      natural: img.naturalWidth * img.naturalHeight,
      shown: img.clientWidth * img.clientHeight * devicePixelRatio ** 2,
    }))
    return { ...r, images }
  })) as Raw

  const result: Run = { tool, caseId: c.id, fixed, raw }
  if (tool === 'quicktrace') {
    result.qt = await page.evaluate(() => {
      const q = (window as unknown as { __QUICKTRACE__?: QuicktraceGlobal }).__QUICKTRACE__
      if (!q) return { issues: [] }
      const plain = (v: unknown) =>
        JSON.parse(
          JSON.stringify(v, (_k, x) =>
            (typeof WeakRef !== 'undefined' && x instanceof WeakRef) || x instanceof Node ? undefined : x,
          ),
        )
      const route = q.routes.get(q.routes.current())
      return {
        issues: plain(q.store.list()) as QtIssue[],
        route: route && { inp: route.inp, cls: route.cls, lcp: route.lcp, interactions: route.interactions },
      }
    })
  }
  if (tool === 'reactscan') {
    result.rs = await page.evaluate(() => {
      const g = globalThis as unknown as ReactScanGlobals
      const events = [...(g.__RS_EVENTS__?.() ?? [])].map((e) => {
        const meta = e.data?.meta ?? {}
        const fr = meta.fiberRenders ?? meta.detailedTiming?.fiberRenders ?? {}
        const top = Object.entries(fr)
          .map(([name, v]) => ({
            name,
            self: Number(v.selfTime ?? 0),
            count: Number(v.renderCount ?? 0),
          }))
          .sort((a, b) => b.self - a.self)
          .slice(0, 5)
        return { kind: e.kind, latency: Number(meta.latency ?? 0), path: meta.detailedTiming?.componentPath ?? [], top }
      })
      const renders = [...(g.__RS_RENDERS__ ?? new Map<string, ReactScanRender>())]
        .map(([name, render]) => ({
          name,
          count: render.count ?? 0,
          time: render.time,
          unnecessary: render.unnecessary ?? 0,
        }))
        .sort((a, b) => b.time - a.time)
        .slice(0, 5)
      return { events, renders }
    })
  }
  if (shot) await page.screenshot({ path: resolve(OUT, 'shots', shot) })
  await context.close()
  return result
}

test('Quicktrace bench', async ({ browser }) => {
  mkdirSync(resolve(OUT, 'shots'), { recursive: true })
  const runs: Run[] = []
  const save = (r: Run) => {
    runs.push(r)
    writeFileSync(resolve(OUT, 'runs.json'), JSON.stringify(runs, null, 1))
  }

  // 1. Detection and attribution: each tool on each planted bug, plus the control page.
  if (PHASES.includes('detect'))
    for (const c of [...CASES, { ...CONTROL, path: undefined }]) {
      for (const tool of ['quicktrace', 'reactscan'] as const) {
        save(await run(browser, tool, c, false, `${c.id}-${tool}.png`))
        console.log(`detect  ${c.id.padEnd(10)} ${tool}`)
      }
    }
  // 2. Fix and re-measure: browser numbers without any tool, before and after the fix;
  //    and whether Quicktrace goes quiet once it's fixed.
  if (PHASES.includes('fix'))
    for (const c of CASES) {
      save(await run(browser, 'none', c, false))
      save(await run(browser, 'none', c, true))
      save(await run(browser, 'quicktrace', c, true))
      console.log(`fix     ${c.id}`)
    }
  // 3. Overhead: the same workloads with each tool and with none.
  if (PHASES.includes('overhead'))
    for (const id of ['checkout', 'search', 'dashboard', 'reflow', 'ticker']) {
      const c = CASES.find((x) => x.id === id)!
      for (let i = 0; i < REPEATS; i++) {
        for (const tool of ['none', 'quicktrace', 'reactscan'] as const) {
          const r = await run(browser, tool, c, false)
          save({ ...r, caseId: `overhead:${id}` })
        }
      }
      console.log(`overhead ${id}`)
    }

  writeReport(
    runs,
    CASES.map((c) => ({ ...c, lines: bugLines(c.file) })),
    resolve(OUT, 'report.md'),
  )
})
