export interface ProfilerTrace {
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
  interval(): number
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
    pending ??= (async () => {
      const parent = current

      begin()
      const trace = parent ? await parent.stop().catch(() => null) : null

      if (trace) trace.sampleInterval = parent!.sampleInterval
      // Keep the previous trace, so a window spanning a rotation still resolves.
      const merged = trace && last ? { ...merge(last, trace), sampleInterval: trace.sampleInterval } : trace

      last = trace
      pending = null

      return merged
    })()
    return pending
  }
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
