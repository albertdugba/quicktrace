import type { RenderSummary } from '@quicktrace/protocol'
import type { Sampler } from '../profiler'
import type { IssueStore } from '../store'
import type { Thresholds } from '../thresholds'

/** Implemented by framework adapters (e.g. @quicktrace/react). */
export interface RenderSource {
  /** Components rendered between two performance.now() timestamps. */
  rendersBetween(start: number, end: number): RenderSummary[]
  /**
   * Record renders of component instances inside one element, from now on.
   * Costs nothing until called; stop() ends the recording.
   */
  watch?(el: Element): RenderWatch
}

export interface RenderWatch {
  report(): { commits: number; renders: RenderSummary[] }
  stop(): void
}

export interface CollectorContext {
  store: IssueStore
  thresholds: Thresholds
  sampler: Sampler | null
  renderSources: RenderSource[]
  /** Windows where the layout-read instrumentation already reported a reflow. */
  reflowWindows: Array<[number, number]>
  /** Turns on the stack-capturing layout-read wrappers (set by the reflow collector). */
  armReflowCapture?: () => void
}
