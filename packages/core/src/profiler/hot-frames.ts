import type { HotFrame } from '@quicktrace/protocol'
import type { ProfilerTrace } from '../profiler'
import { libraryOf, libraryOfSource, resolveLineColumn } from '../sourcemap'
import { cleanFunctionName, isIgnoredURL, isOwnSource } from '../stack'

interface HotFramesOptions {
  trace: ProfilerTrace
  start: number
  end: number
  interval?: number
}

/** Per frame id: samples it was on the stack for, and samples it was the innermost app frame for. */
interface SampleCounts {
  total: Map<number, number>
  self: Map<number, number>
  counted: number
}

/** One function's samples, summed over every frame id it appears under. */
interface FrameGroup {
  frameId: number
  total: number
  self: number
}

// Take extra app candidates: in bundled dev builds some "app" frames turn out to be
// dependencies or Quicktrace once source-mapped, and are dropped or reclassified.
const APP_CANDIDATES = 12
const APP_RESULTS = 5
const LIBRARY_RESULTS = 2

const increment = (counts: Map<number, number>, key: number) => counts.set(key, (counts.get(key) ?? 0) + 1)

const urlOf = (trace: ProfilerTrace, frameId: number) => {
  const frame = trace.frames[frameId]!
  return frame.resourceId === undefined ? '' : (trace.resources[frame.resourceId] ?? '')
}

/** Frame ids on one sample's stack, innermost first; parent links walk outward. */
function* stackOf(trace: ProfilerTrace, stackId: number) {
  for (let id: number | undefined = stackId; id !== undefined; id = trace.stacks[id]?.parentId) {
    yield trace.stacks[id]!.frameId
  }
}

function countSamples(trace: ProfilerTrace, start: number, end: number): SampleCounts {
  const counts: SampleCounts = { total: new Map(), self: new Map(), counted: 0 }

  for (const sample of trace.samples) {
    if (sample.timestamp < start || sample.timestamp > end || sample.stackId === undefined) continue
    counts.counted++

    const seen = new Set<string>()
    let innermostApp: number | undefined

    for (const frameId of stackOf(trace, sample.stackId)) {
      const url = urlOf(trace, frameId)
      if (!url || isIgnoredURL(url)) continue

      const frame = trace.frames[frameId]!
      const key = `${url}|${frame.name}|${frame.line}|${frame.column}`
      if (seen.has(key)) continue // recursion counts once
      seen.add(key)

      increment(counts.total, frameId)
      if (innermostApp === undefined && !libraryOf(url)) innermostApp = frameId
    }

    if (innermostApp !== undefined) increment(counts.self, innermostApp)
  }

  return counts
}

/** The same function can appear as several frame ids across a merged trace: group by location. */
function groupByLocation(trace: ProfilerTrace, counts: SampleCounts): FrameGroup[] {
  const groups = new Map<string, FrameGroup>()

  for (const [frameId, samples] of counts.total) {
    const frame = trace.frames[frameId]!
    const key = `${urlOf(trace, frameId).split('?')[0]}|${frame.name}|${frame.line}|${frame.column}`
    const group = groups.get(key) ?? { frameId, total: 0, self: 0 }
    group.total += samples
    group.self += counts.self.get(frameId) ?? 0
    groups.set(key, group)
  }

  return [...groups.values()].sort((left, right) => right.total - left.total)
}

async function toHotFrame(trace: ProfilerTrace, group: FrameGroup, interval: number): Promise<HotFrame | null> {
  const frame = trace.frames[group.frameId]!
  const url = urlOf(trace, group.frameId)
  const base = {
    functionName: cleanFunctionName(frame.name) || '(anonymous)',
    samples: group.total,
    totalMs: Math.round(group.total * interval),
    selfMs: Math.round(group.self * interval),
  }

  const library = libraryOf(url)
  if (library) return { ...base, library }

  const source = frame.line ? await resolveLineColumn(url, frame.line, frame.column ?? 1) : undefined
  if (source && isOwnSource(source.file)) return null

  const sourceLibrary = source && libraryOfSource(source.file)

  return sourceLibrary ? { ...base, library: sourceLibrary } : { ...base, source }
}

/** Hottest functions in a time window: app code first, then the busiest dependencies. */
export async function hotFrames({
  trace,
  start,
  end,
  interval = trace.sampleInterval ?? 10,
}: HotFramesOptions): Promise<HotFrame[]> {
  const counts = countSamples(trace, start, end)
  if (!counts.counted) return []

  const ranked = groupByLocation(trace, counts)
  const isLibraryGroup = (group: FrameGroup) => !!libraryOf(urlOf(trace, group.frameId))
  const candidates = [
    ...ranked.filter((group) => !isLibraryGroup(group)).slice(0, APP_CANDIDATES),
    ...ranked.filter(isLibraryGroup).slice(0, LIBRARY_RESULTS),
  ]

  const resolved = await Promise.all(candidates.map((group) => toHotFrame(trace, group, interval)))
  const kept = resolved.filter((hot): hot is HotFrame => hot !== null)

  return [
    ...kept.filter((hot) => !hot.library).slice(0, APP_RESULTS),
    ...kept.filter((hot) => hot.library).slice(0, LIBRARY_RESULTS),
  ]
}
