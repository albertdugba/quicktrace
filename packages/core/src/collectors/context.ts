import type { RenderSummary } from '@quicktrace/protocol'
import type { Sampler } from '../profiler'
import type { IssueStore } from '../store'
import type { ThreadLog } from '../thread'
import type { Thresholds } from '../thresholds'

export interface RenderSource {
  rendersBetween(start: number, end: number): RenderSummary[]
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
  reflowWindows: Array<[number, number]>
  thread?: ThreadLog
  armReflowCapture?: () => void
}
