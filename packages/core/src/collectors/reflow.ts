import { elementRef, isOwnNode } from '../dom'
import { supports } from '../loaf'
import { routes } from '../routes'
import { withElementSnippet } from '../sourcemap'
import { type AnyFunction, captureStack, firstAppFrame, isIgnoredURL, type RawFrame, resolveFrames } from '../stack'
import type { CollectorContext } from './context'

/**
 * Forced reflow detection at the exact line of code.
 *
 * Layout-reading APIs are wrapped and timed. A read that's clean costs
 * microseconds; a read that forces the browser to recalculate layout takes
 * measurably longer. Only those slow reads capture a stack trace, so the cost
 * stays low, and they're grouped by call site within the current task.
 */

const MIN_READ_MS = 0.03

const GETTERS: Array<[object, string[]]> = [
  [HTMLElement.prototype, ['offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft', 'offsetParent', 'innerText']],
  [
    Element.prototype,
    [
      'clientWidth',
      'clientHeight',
      'clientTop',
      'clientLeft',
      'scrollWidth',
      'scrollHeight',
      'scrollTop',
      'scrollLeft',
    ],
  ],
]
const METHODS: Array<[object, string[]]> = [[Element.prototype, ['getBoundingClientRect', 'getClientRects']]]

interface Site {
  key: string
  frames: RawFrame[]
  totalMs: number
  reads: number
  apis: Map<string, number>
  targets: Map<Element, number>
  startedAt: number
}

/**
 * 'auto' (default): Long Animation Frames report forced reflows cheaply; the
 * wrappers install the first time one is seen, so repeats get the exact line.
 * 'always': install up front (also used when the browser has no LoAF).
 */
export type ReflowCapture = 'auto' | 'always' | 'off'

export function collectReflows(ctx: CollectorContext, mode: ReflowCapture = 'auto'): () => void {
  const sites = new Map<string, Site>()
  const restore: Array<() => void> = []
  let recording = false
  let flushQueued = false

  function record(api: string, target: unknown, ms: number, wrapper: AnyFunction) {
    // Quicktrace measuring its own UI is not the app's problem.
    if (recording || (target instanceof Node && isOwnNode(target))) return
    recording = true
    try {
      const frames = captureStack(wrapper)
      const top = firstAppFrame(frames) ?? frames.find((f) => !isIgnoredURL(f.url))
      if (!top) return // only Quicktrace or other dev tools were reading layout
      const key = `${top.url.split('?')[0]}:${top.line}:${top.column}`
      let site = sites.get(key)
      if (!site) {
        site = {
          key,
          frames,
          totalMs: 0,
          reads: 0,
          apis: new Map(),
          targets: new Map(),
          startedAt: performance.now() - ms,
        }
        sites.set(key, site)
      }
      site.totalMs += ms
      site.reads++
      site.apis.set(api, (site.apis.get(api) ?? 0) + 1)
      if (target instanceof Element) site.targets.set(target, (site.targets.get(target) ?? 0) + 1)
      if (!flushQueued) {
        flushQueued = true
        setTimeout(() => void flush(), 0)
      }
    } finally {
      recording = false
    }
  }

  async function flush() {
    flushQueued = false
    const batch = [...sites.values()]
    sites.clear()
    const now = performance.now()
    for (const site of batch) {
      if (site.totalMs < ctx.thresholds['forced-reflow'].needsImprovement) continue
      ctx.reflowWindows.push([site.startedAt, now])
      if (ctx.reflowWindows.length > 50) ctx.reflowWindows.shift()

      const appFrames = site.frames.filter((f) => !isIgnoredURL(f.url)).slice(0, 8)
      const resolved = await resolveFrames(appFrames)
      const callSite = resolved.find((f) => f.source && !f.library) ?? resolved[0]
      const target = [...site.targets.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
      const element = target?.isConnected ? await withElementSnippet(elementRef(target)) : undefined
      const apis = [...site.apis.entries()].sort((a, b) => b[1] - a[1]).map(([api]) => api)
      const fn = callSite?.functionName || callSite?.source?.functionName

      // Replace rough frame-level reports now that we have the line. They name
      // whichever function the frame data or CPU samples pointed at: this one
      // or a caller of it (an event handler), so match anywhere in the stack.
      // Compare method names without their class (`arrange` vs `Board.arrange`).
      const method = (name = '') => name.split('.').pop()!.replace(/\(\)$/, '')
      const onStack = new Set(
        resolved
          .filter((f) => f.source && !f.library)
          .map((f) => `${f.source!.file}|${method(f.functionName || f.source!.functionName)}`),
      )
      for (const old of ctx.store.list()) {
        if (old.kind !== 'forced-reflow' || old.details.layoutReads !== undefined || !old.callSite?.source) continue
        if (onStack.has(`${old.callSite.source.file}|${method(old.callSite.functionName)}`)) ctx.store.remove(old.id)
      }

      ctx.store.report(
        {
          fingerprint: `forced-reflow|${site.key}`,
          kind: 'forced-reflow',
          title: `Forced reflow in ${fn ? `${fn}()` : (callSite?.source?.file ?? 'script')}`,
          value: Math.round(site.totalMs),
          unit: 'ms',
          threshold: ctx.thresholds['forced-reflow'],
          page: routes().routeAt(site.startedAt),
          element,
          callSite,
          stack: resolved,
          at: { start: site.startedAt, end: now },
          details: {
            layoutReads: site.reads,
            readVia: apis.slice(0, 3).join(', '),
            avgReadMs: Number((site.totalMs / site.reads).toFixed(2)),
          },
        },
        target ? { elements: [new WeakRef(target)] } : undefined,
      )
    }
  }

  const time = (api: string, target: unknown, run: () => unknown, wrapper: AnyFunction) => {
    const t = performance.now()
    const value = run()
    const ms = performance.now() - t
    if (ms >= MIN_READ_MS) record(api, target, ms, wrapper)
    return value
  }

  let installed = false
  const install = () => {
    if (installed || mode === 'off') return
    installed = true
    installWrappers()
  }

  function installWrappers() {
    for (const [proto, names] of GETTERS) {
      for (const name of names) {
        const desc = Object.getOwnPropertyDescriptor(proto, name)
        const get = desc?.get
        if (!desc || !get) continue
        const wrapped = function (this: unknown) {
          return time(name, this, () => get.call(this), wrapped)
        }
        Object.defineProperty(proto, name, { ...desc, get: wrapped })
        restore.push(() => Object.defineProperty(proto, name, desc))
      }
    }
    for (const [proto, names] of METHODS) {
      for (const name of names) {
        const original = (proto as Record<string, unknown>)[name] as (...args: unknown[]) => unknown
        if (typeof original !== 'function') continue
        const wrapped = function (this: unknown, ...args: unknown[]) {
          return time(name, this, () => original.apply(this, args), wrapped)
        }
        ;(proto as Record<string, unknown>)[name] = wrapped
        restore.push(() => ((proto as Record<string, unknown>)[name] = original))
      }
    }
  }

  ctx.armReflowCapture = install
  if (mode === 'always' || !supports('long-animation-frame')) install()

  return () => {
    for (const undo of restore) undo()
  }
}
