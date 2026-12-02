import type { HotFrame } from '@quicktrace/protocol'
import { libraryOf, libraryOfSource, resolveLineColumn } from './sourcemap'
import { cleanFunctionName, isIgnoredURL, isOwnSource } from './stack'

/**
 * CPU sampling through the JS Self-Profiling API (Chromium). Requires the page
 * to be served with `Document-Policy: js-profiling`, which the bundler plugin
 * adds in dev. This is what sees *inside* framework event dispatch: React's
 * `dispatchDiscreteEvent` → your `saveSettings` → your `blockFor`.
 */

export interface ProfilerTrace {
  /** The interval the browser actually used (it may be coarser than requested). */
  sampleInterval?: number
  resources: string[]
  frames: Array<{
    name: string
    resourceId?: number
    line?: number
    column?: number
  }>
  stacks: Array<{ parentId?: number; frameId: number }>
  samples: Array<{ timestamp: number; stackId?: number }>
}

interface JSProfiler {
  readonly sampleInterval: number
  stop(): Promise<ProfilerTrace>
}

declare const Profiler:
  | {
      new (init: { sampleInterval: number; maxBufferSize: number }): JSProfiler
    }
  | undefined

const ROTATE_MS = 20_000

export interface Sampler {
  /** Effective sampling interval in ms (10ms on most platforms, 16ms on Windows). */
  interval(): number
  /** Stops the current profile, starts a fresh one, and returns what was recorded. */
  snapshot(): Promise<ProfilerTrace | null>
  stop(): void
}

export function createSampler(): Sampler | null {
  if (typeof Profiler === 'undefined') return null
  let current: JSProfiler | null = null
  const begin = () => {
    try {
      current = new Profiler!({ sampleInterval: 5, maxBufferSize: 20_000 })
    } catch {
      current = null // missing Document-Policy header
    }
  }
  begin()
  if (!current) return null

  let last: ProfilerTrace | null = null
  let pending: Promise<ProfilerTrace | null> | null = null
  const snapshot = () => {
    // Concurrent callers share one stop/restart.
    pending ??= (async () => {
      const p = current
      begin()
      const trace = p ? await p.stop().catch(() => null) : null
      if (trace) trace.sampleInterval = p!.sampleInterval
      // Keep the previous trace too, so a window spanning a rotation still resolves.
      const merged = trace && last ? { ...merge(last, trace), sampleInterval: trace.sampleInterval } : trace
      last = trace
      pending = null
      return merged
    })()
    return pending
  }
  // Rotate regularly so the buffer never fills up.
  const timer = setInterval(() => void snapshot(), ROTATE_MS)
  return {
    snapshot,
    interval: () => current?.sampleInterval ?? 10,
    stop() {
      clearInterval(timer)
      void current?.stop()
    },
  }
}

function merge(a: ProfilerTrace, b: ProfilerTrace): ProfilerTrace {
  const resourceOffset = a.resources.length
  const frameOffset = a.frames.length
  const stackOffset = a.stacks.length
  return {
    resources: [...a.resources, ...b.resources],
    frames: [
      ...a.frames,
      ...b.frames.map((f) => ({
        ...f,
        resourceId: f.resourceId === undefined ? undefined : f.resourceId + resourceOffset,
      })),
    ],
    stacks: [
      ...a.stacks,
      ...b.stacks.map((s) => ({
        frameId: s.frameId + frameOffset,
        parentId: s.parentId === undefined ? undefined : s.parentId + stackOffset,
      })),
    ],
    samples: [
      ...a.samples,
      ...b.samples.map((s) => ({
        ...s,
        stackId: s.stackId === undefined ? undefined : s.stackId + stackOffset,
      })),
    ],
  }
}

/** Hottest functions in a time window: app code first, then the busiest dependencies. */
export async function hotFrames(
  trace: ProfilerTrace,
  start: number,
  end: number,
  interval = trace.sampleInterval ?? 10,
): Promise<HotFrame[]> {
  const total = new Map<number, number>()
  const self = new Map<number, number>()
  let counted = 0

  for (const sample of trace.samples) {
    if (sample.timestamp < start || sample.timestamp > end || sample.stackId === undefined) continue
    counted++
    const seen = new Set<string>()
    let innermostApp: number | undefined
    for (let id: number | undefined = sample.stackId; id !== undefined; id = trace.stacks[id]?.parentId) {
      const frameId = trace.stacks[id]!.frameId
      const frame = trace.frames[frameId]!
      const url = frame.resourceId === undefined ? '' : (trace.resources[frame.resourceId] ?? '')
      if (!url || isIgnoredURL(url)) continue
      const key = `${url}|${frame.name}|${frame.line}|${frame.column}`
      if (seen.has(key)) continue // recursion counts once
      seen.add(key)
      total.set(frameId, (total.get(frameId) ?? 0) + 1)
      if (innermostApp === undefined && !libraryOf(url)) innermostApp = frameId
    }
    if (innermostApp !== undefined) self.set(innermostApp, (self.get(innermostApp) ?? 0) + 1)
  }
  if (!counted) return []

  // Same function can appear as several frame ids across a merged trace: group by location.
  const groups = new Map<string, { frameId: number; total: number; self: number }>()
  for (const [frameId, n] of total) {
    const f = trace.frames[frameId]!
    const url = trace.resources[f.resourceId!]!
    const key = `${url.split('?')[0]}|${f.name}|${f.line}|${f.column}`
    const g = groups.get(key) ?? { frameId, total: 0, self: 0 }
    g.total += n
    g.self += self.get(frameId) ?? 0
    groups.set(key, g)
  }

  const ranked = [...groups.values()].sort((a, b) => b.total - a.total)
  const libs = ranked.filter((g) => libraryOf(trace.resources[trace.frames[g.frameId]!.resourceId!]!)).slice(0, 2)

  // Take extra candidates: in bundled dev builds some "app" frames turn out to be
  // dependencies or Quicktrace once source-mapped, and are reclassified below.
  const candidates = [
    ...ranked.filter((g) => !libraryOf(trace.resources[trace.frames[g.frameId]!.resourceId!]!)).slice(0, 12),
    ...libs,
  ]
  const resolved = await Promise.all(
    candidates.map(async (g): Promise<HotFrame | null> => {
      const f = trace.frames[g.frameId]!
      const url = trace.resources[f.resourceId!]!
      const library = libraryOf(url)
      const functionName = cleanFunctionName(f.name) || '(anonymous)'
      const base = {
        functionName,
        samples: g.total,
        totalMs: Math.round(g.total * interval),
        selfMs: Math.round(g.self * interval),
      }
      if (library) return { ...base, library }
      const source = f.line ? await resolveLineColumn(url, f.line, f.column ?? 1) : undefined
      if (source && isOwnSource(source.file)) return null
      const lib = source && libraryOfSource(source.file)
      if (lib) return { ...base, library: lib }
      return { ...base, source }
    }),
  )
  const kept = resolved.filter((h): h is HotFrame => h !== null)
  return [...kept.filter((h) => !h.library).slice(0, 5), ...kept.filter((h) => h.library).slice(0, 2)]
}
