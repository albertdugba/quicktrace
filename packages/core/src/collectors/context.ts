import type { RenderSummary } from '@quicktrace/protocol'
import type { Sampler } from '../profiler'
import type { IssueStore } from '../store'
import type { ThreadLog } from '../thread'
import type { Thresholds } from '../thresholds'

/** Implemented by framework adapters (e.g. @quicktrace/react). */
export interface RenderSource {
  /** Components rendered between two performance.now() timestamps. */
  rendersBetween(start: number, end: number): RenderSummary[]
  /**
   * Record renders of component instances inside one element, from now on.
   * Costs nothing until called; stop() ends the recording.
   */
  watch?(element: Element): RenderWatch
}

interface RenderReport {
  commits: number
  renders: RenderSummary[]
}

export interface RenderWatch {
  report(): RenderReport
  stop(): void
}

export interface CollectorContext {
  store: IssueStore
  thresholds: Thresholds
  sampler: Sampler | null
  renderSources: RenderSource[]
  /** Windows where the layout-read instrumentation already reported a reflow. */
  reflowWindows: Array<[number, number]>
  /** Recent long frames, for the panel's main-thread strip. */
  thread?: ThreadLog
  /** Turns on the stack-capturing layout-read wrappers (set by the reflow collector). */
  armReflowCapture?: () => void
}
