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

interface ProfilerInit {
  sampleInterval: number
  maxBufferSize: number
}

declare const Profiler:
  | {
      new (init: ProfilerInit): JSProfiler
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
      const parent = current

      begin()
      const trace = parent ? await parent.stop().catch(() => null) : null

      if (trace) trace.sampleInterval = parent!.sampleInterval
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

function merge(earlier: ProfilerTrace, later: ProfilerTrace): ProfilerTrace {
  const resourceOffset = earlier.resources.length
  const frameOffset = earlier.frames.length
  const stackOffset = earlier.stacks.length

  return {
    resources: [...earlier.resources, ...later.resources],
    frames: [
      ...earlier.frames,
      ...later.frames.map((frame) => ({
        ...frame,
        resourceId: frame.resourceId === undefined ? undefined : frame.resourceId + resourceOffset,
      })),
    ],
    stacks: [
      ...earlier.stacks,
      ...later.stacks.map((stack) => ({
        frameId: stack.frameId + frameOffset,
        parentId: stack.parentId === undefined ? undefined : stack.parentId + stackOffset,
      })),
    ],
    samples: [
      ...earlier.samples,
      ...later.samples.map((sample) => ({
        ...sample,
        stackId: sample.stackId === undefined ? undefined : sample.stackId + stackOffset,
      })),
    ],
  }
}

export { hotFrames } from './profiler/hot-frames'
