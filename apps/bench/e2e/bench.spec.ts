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

interface RunOptions {
  id: string
  path?: string
  scenario: BenchCase['scenario']
}

async function run(browser: Browser, tool: Tool, benchCase: RunOptions, fixed: boolean, shot?: string): Promise<Run> {
  const context = await browser.newContext()

  await context.addInitScript(RAW_RECORDER)
  const page = await context.newPage()

  await page.goto(`http://localhost:${PORTS[tool]}${urlFor(benchCase, fixed)}`, { waitUntil: 'load' })
  await page.waitForTimeout(300)
  await benchCase.scenario(page)
  await page.waitForTimeout(SETTLE_MS)

  const raw = (await page.evaluate(() => {
    const raw = (window as unknown as { __RAW__: Raw }).__RAW__
    const images = [...document.images].map((image) => ({
      src: image.currentSrc,
      natural: image.naturalWidth * image.naturalHeight,
      shown: image.clientWidth * image.clientHeight * devicePixelRatio ** 2,
    }))
    return { ...raw, images }
  })) as Raw

  const result: Run = { tool, caseId: benchCase.id, fixed, raw }

  if (tool === 'quicktrace') {
    result.qt = await page.evaluate(() => {
      const quicktrace = (window as unknown as { __QUICKTRACE__?: QuicktraceGlobal }).__QUICKTRACE__
      if (!quicktrace) return { issues: [] }

      const plain = (value: unknown) =>
        JSON.parse(
          JSON.stringify(value, (_key, value) =>
            (typeof WeakRef !== 'undefined' && value instanceof WeakRef) || value instanceof Node ? undefined : value,
          ),
        )
      const route = quicktrace.routes.get(quicktrace.routes.current())

      return {
        issues: plain(quicktrace.store.list()) as QtIssue[],
        route: route && { inp: route.inp, cls: route.cls, lcp: route.lcp, interactions: route.interactions },
      }
    })
  }
  if (tool === 'reactscan') {
    result.rs = await page.evaluate(() => {
      const globals = globalThis as unknown as ReactScanGlobals
      const events = [...(globals.__RS_EVENTS__?.() ?? [])].map((event) => {
        const meta = event.data?.meta ?? {}
        const fiberRenders = meta.fiberRenders ?? meta.detailedTiming?.fiberRenders ?? {}
        const top = Object.entries(fiberRenders)
          .map(([name, value]) => ({
            name,
            self: Number(value.selfTime ?? 0),
            count: Number(value.renderCount ?? 0),
          }))
          .sort((left, right) => right.self - left.self)
          .slice(0, 5)

        return {
          kind: event.kind,
          latency: Number(meta.latency ?? 0),
          path: meta.detailedTiming?.componentPath ?? [],
          top,
        }
      })
      const renders = [...(globals.__RS_RENDERS__ ?? new Map<string, ReactScanRender>())]
        .map(([name, render]) => ({
          name,
          count: render.count ?? 0,
          time: render.time,
          unnecessary: render.unnecessary ?? 0,
        }))
        .sort((left, right) => right.time - left.time)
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
  const save = (finished: Run) => {
    runs.push(finished)
    writeFileSync(resolve(OUT, 'runs.json'), JSON.stringify(runs, null, 1))
  }

  // 1. Detection and attribution: each tool on each planted bug, plus the control page.
  if (PHASES.includes('detect'))
    for (const benchCase of [...CASES, { ...CONTROL, path: undefined }]) {
      for (const tool of ['quicktrace', 'reactscan'] as const) {
        save(await run(browser, tool, benchCase, false, `${benchCase.id}-${tool}.png`))
        console.log(`detect  ${benchCase.id.padEnd(10)} ${tool}`)
      }
    }
  // 2. Fix and re-measure: browser numbers without any tool, before and after the fix;
  //    and whether Quicktrace goes quiet once it's fixed.
  if (PHASES.includes('fix'))
    for (const benchCase of CASES) {
      save(await run(browser, 'none', benchCase, false))
      save(await run(browser, 'none', benchCase, true))
      save(await run(browser, 'quicktrace', benchCase, true))
      console.log(`fix     ${benchCase.id}`)
    }
  // 3. Overhead: the same workloads with each tool and with none.
  if (PHASES.includes('overhead'))
    for (const id of ['checkout', 'search', 'dashboard', 'reflow', 'ticker']) {
      const benchCase = CASES.find((candidate) => candidate.id === id)!
      for (let item = 0; item < REPEATS; item++) {
        for (const tool of ['none', 'quicktrace', 'reactscan'] as const) {
          const result = await run(browser, tool, benchCase, false)
          save({ ...result, caseId: `overhead:${id}` })
        }
      }
      console.log(`overhead ${id}`)
    }

  writeReport(
    runs,
    CASES.map((benchCase) => ({ ...benchCase, lines: bugLines(benchCase.file) })),
    resolve(OUT, 'report.md'),
  )
})
