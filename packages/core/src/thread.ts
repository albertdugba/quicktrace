import type { TimeSpan } from '@quicktrace/protocol'
import { forcedLayoutMs } from './collectors/frames/scripts'
import type { LoAFEntry, LoAFScript } from './loaf'
import { libraryOf } from './sourcemap'

/** One piece of work inside a frame: a script, or the frame's own rendering. */
export interface ThreadSlice {
  label: string
  kind: 'script' | 'render'
  /** Offset from the frame's start. */
  offset: number
  duration: number
  /** Style and layout the script forced while it ran. */
  forcedLayout: number
}

/** A long animation frame on the main thread (50 ms and up, per the LoAF spec). */
export interface ThreadFrame {
  start: number
  duration: number
  blocking: number
  page: string
  slices: ThreadSlice[]
  /** Fingerprints of the issues that happened during this frame. */
  causes: string[]
}

export interface ThreadLog {
  add: (frame: ThreadFrame) => void
  list: () => ThreadFrame[]
  /** Marks the frames an issue occurrence overlaps as caused by it. */
  tag: (at: TimeSpan, fingerprint: string) => void
  /** Moves frames from an issue that was replaced to the issue that replaced it. */
  retag: (from: string, to: string) => void
  subscribe: (listener: () => void) => () => void
}

const MAX_FRAMES = 120
const MAX_SLICES = 6
// Some issues are reported before the browser delivers their frame; tags wait here for it.
const MAX_PENDING = 50

interface Tag {
  at: TimeSpan
  fingerprint: string
}

const overlaps = (frame: ThreadFrame, at: Tag['at']) => frame.start < at.end && frame.start + frame.duration > at.start

function withTags(frame: ThreadFrame, tags: Tag[]): ThreadFrame {
  const causes = tags
    .filter((tag) => overlaps(frame, tag.at) && !frame.causes.includes(tag.fingerprint))
    .map((tag) => tag.fingerprint)
  return causes.length ? { ...frame, causes: [...new Set([...frame.causes, ...causes])] } : frame
}

/** A bounded, observable record of recent long frames, oldest first. */
export function createThreadLog(max = MAX_FRAMES): ThreadLog {
  let frames: ThreadFrame[] = []
  let pending: Tag[] = []
  const listeners = new Set<() => void>()
  const notify = () => {
    for (const listener of listeners) listener()
  }

  return {
    add(frame) {
      frames = [...frames, withTags(frame, pending)].slice(-max)
      notify()
    },
    tag(at, fingerprint) {
      const tag = { at, fingerprint }

      pending = [...pending, tag].slice(-MAX_PENDING)
      const tagged = frames.map((frame) => withTags(frame, [tag]))
      if (tagged.every((frame, index) => frame === frames[index])) return

      frames = tagged
      notify()
    },
    retag(from, to) {
      const move = (fingerprint: string) => (fingerprint === from ? to : fingerprint)

      pending = pending.map((tag) => ({ ...tag, fingerprint: move(tag.fingerprint) }))
      frames = frames.map((frame) =>
        frame.causes.includes(from) ? { ...frame, causes: [...new Set(frame.causes.map(move))] } : frame,
      )
      notify()
    },
    list: () => frames,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export function wasBusy(entry: LoAFEntry): boolean {
  return entry.blockingDuration > 0 || entry.scripts.length > 0
}

/** The frame as the panel draws it: its longest scripts plus the rendering step at its end. */
export function toThreadFrame(entry: LoAFEntry, page: string, isOwn: (script: LoAFScript) => boolean): ThreadFrame {
  const scripts = entry.scripts
    .filter((script) => !isOwn(script))
    .sort((left, right) => right.duration - left.duration)
    .slice(0, MAX_SLICES)
    .map((script) => scriptSlice(entry, script))
  const render = renderSlice(entry)
  return {
    start: entry.startTime,
    duration: entry.duration,
    blocking: entry.blockingDuration,
    page,
    slices: [...scripts, ...(render ? [render] : [])].sort((left, right) => left.offset - right.offset),
    causes: [],
  }
}

function scriptSlice(entry: LoAFEntry, script: LoAFScript): ThreadSlice {
  return {
    label: scriptLabel(script),
    kind: 'script',
    offset: Math.max(0, script.startTime - entry.startTime),
    duration: script.duration,
    forcedLayout: forcedLayoutMs(script),
  }
}

/**
 * App functions by name. A framework's wrapper (Vue's `invoker`, React's `dispatchEvent`) says nothing, so those are
 * named by what triggered them: `BUTTON.onclick` becomes `click`, `TimerHandler:setTimeout` becomes `setTimeout`.
 */
function scriptLabel(script: LoAFScript): string {
  if (script.sourceFunctionName && !libraryOf(script.sourceURL)) return `${script.sourceFunctionName}()`

  const trigger = script.invoker.split(/[.:]/).pop() ?? ''

  if (script.invokerType === 'event-listener') return trigger.replace(/^on/, '') || 'event'

  return trigger || 'script'
}

// renderStart is 0 when the frame never rendered (no visual update).
function renderSlice(entry: LoAFEntry): ThreadSlice | null {
  if (!entry.renderStart) return null

  const offset = entry.renderStart - entry.startTime
  const duration = entry.startTime + entry.duration - entry.renderStart
  if (duration < 1) return null

  return { label: 'Rendering', kind: 'render', offset, duration, forcedLayout: 0 }
}
