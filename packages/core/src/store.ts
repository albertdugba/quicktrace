import type { Issue, Rect, Severity } from '@quicktrace/protocol'
import { ownerComponent } from './components'
import { issueIdOf } from './issue-id'
import { primaryLocation } from './primary-location'
import { rate } from './thresholds'

export type IssueInput = Omit<Issue, 'id' | 'severity' | 'firstSeen' | 'lastSeen' | 'count'>

/** Visual evidence that can't be serialised: live elements and rects at the time. */
export interface Evidence {
  elements: WeakRef<Element>[]
  shifts?: Array<{ previous: Rect; current: Rect; scrollX: number; scrollY: number }>
}

export type StoreEvent =
  | { type: 'added'; issue: Issue }
  | { type: 'updated'; issue: Issue }
  | { type: 'removed'; id: string }
  | { type: 'cleared' }

/** One observation of a problem, whether or not it was over budget. */
export interface Measurement {
  fingerprint: string
  kind: Issue['kind']
  page: string
  /** Source file it was traced to, when known. */
  file?: string
  value: number
  isOverBudget: boolean
  at?: Issue['at']
}

export interface StoreOptions {
  maxIssues?: number
  /** Called for every occurrence that is over budget (e.g. to draw it on a DevTools track). */
  onOccurrence?: (input: IssueInput & { severity: Issue['severity'] }) => void
  now?: () => number
  /**
   * When an occurrence happened, for `firstSeen`/`lastSeen`. Collectors report
   * in batches, so the time of the report would squash a recurring problem's
   * occurrences together. Default: when it is reported.
   */
  timeOf?: (input: IssueInput) => number
}

/** Fills in the owning component, and scopes the fingerprint to the page unless the issue is about a file. */
function normalizeInput(raw: IssueInput): IssueInput {
  const owner = !raw.component && !raw.element?.component ? ownerComponent(raw) : undefined
  const withOwner = owner ? { ...raw, component: owner } : raw

  // The same problem on two routes is two issues; a heavy file is one issue wherever it loads.
  const isPageIndependent = raw.kind === 'heavy-resource' || raw.kind === 'render-blocking'

  return isPageIndependent ? withOwner : { ...withOwner, fingerprint: `${raw.page}|${raw.fingerprint}` }
}

const measurementOf = (input: IssueInput, isOverBudget: boolean): Measurement => ({
  fingerprint: input.fingerprint,
  kind: input.kind,
  page: input.page,
  file: primaryLocation(input)?.file,
  value: input.value,
  isOverBudget,
  at: input.at,
})

export class IssueStore {
  private issues = new Map<string, Issue>()
  private byFingerprint = new Map<string, string>()
  private evidence = new Map<string, Evidence>()
  private ignored = new Set<string>()
  private listeners = new Set<(event: StoreEvent) => void>()
  private measurementListeners = new Set<(measurement: Measurement) => void>()
  private readonly max: number
  private readonly timeOf: (input: IssueInput) => number
  private readonly onOccurrence?: StoreOptions['onOccurrence']

  constructor(options: StoreOptions = {}) {
    this.max = options.maxIssues ?? 200
    const now = options.now ?? (() => Date.now())

    this.timeOf = options.timeOf ?? (() => now())
    this.onOccurrence = options.onOccurrence
  }

  /** Records an observation. Returns the issue, or null when within budget or ignored. */
  report(raw: IssueInput, evidence?: Evidence): Issue | null {
    const input = normalizeInput(raw)
    if (this.ignored.has(input.fingerprint)) return null

    const severity = rate(input.value, input.threshold)

    this.emitMeasurement(measurementOf(input, !!severity))
    if (!severity) return null

    this.onOccurrence?.({ ...input, severity })

    const now = this.timeOf(input)
    const existingId = this.byFingerprint.get(input.fingerprint)
    const existing = existingId ? this.issues.get(existingId) : undefined

    return existing
      ? this.recordRepeat(existing, input, severity, now, evidence)
      : this.recordFirst(input, severity, now, evidence)
  }

  private recordRepeat(existing: Issue, input: IssueInput, severity: Severity, now: number, evidence?: Evidence) {
    // Ties refresh the evidence too: a later repeat may carry better attribution.
    const isWorse = input.value >= existing.value
    const repeat = { lastSeen: now, count: existing.count + 1 }
    const updated: Issue = isWorse
      ? { ...existing, ...input, page: existing.page, severity, ...repeat }
      : { ...existing, ...repeat }

    this.issues.set(existing.id, updated)
    if (isWorse && evidence) this.evidence.set(existing.id, evidence)
    this.emit({ type: 'updated', issue: updated })

    return updated
  }

  private recordFirst(input: IssueInput, severity: Severity, now: number, evidence?: Evidence) {
    const issue: Issue = {
      ...input,
      id: issueIdOf(input.fingerprint),
      severity,
      firstSeen: now,
      lastSeen: now,
      count: 1,
    }

    this.issues.set(issue.id, issue)
    this.byFingerprint.set(issue.fingerprint, issue.id)
    if (evidence) this.evidence.set(issue.id, evidence)
    this.evictOverflow()
    this.emit({ type: 'added', issue })

    return issue
  }

  list(): Issue[] {
    return [...this.issues.values()]
  }

  get(id: string): Issue | undefined {
    return this.issues.get(id)
  }

  /** Live elements still attached to the document for an issue. */
  elementsFor(id: string): Element[] {
    const refs = this.evidence.get(id)?.elements ?? []
    return refs.map((ref) => ref.deref()).filter((element): element is Element => !!element?.isConnected)
  }

  shiftsFor(id: string): Evidence['shifts'] {
    return this.evidence.get(id)?.shifts
  }

  /** Hides this issue and any future repeat of it (same fingerprint). */
  ignore(id: string): void {
    const issue = this.issues.get(id)
    if (!issue) return

    this.ignored.add(issue.fingerprint)
    this.remove(id)
  }

  remove(id: string): void {
    const issue = this.issues.get(id)
    if (!issue) return

    this.issues.delete(id)
    this.byFingerprint.delete(issue.fingerprint)
    this.evidence.delete(id)
    this.emit({ type: 'removed', id })
  }

  clear(): void {
    this.issues.clear()
    this.byFingerprint.clear()
    this.evidence.clear()
    this.emit({ type: 'cleared' })
  }

  subscribe(listener: (event: StoreEvent) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Hears every measurement, within budget too: fix checks need the value after a fix. */
  onMeasurement(listener: (measurement: Measurement) => void): () => void {
    this.measurementListeners.add(listener)
    return () => this.measurementListeners.delete(listener)
  }

  private emitMeasurement(measurement: Measurement): void {
    for (const listener of this.measurementListeners) listener(measurement)
  }

  private evictOverflow(): void {
    if (this.issues.size <= this.max) return
    const oldest = [...this.issues.values()].sort((left, right) => left.lastSeen - right.lastSeen)[0]
    if (oldest) this.remove(oldest.id)
  }

  private emit(event: StoreEvent): void {
    for (const listener of this.listeners) listener(event)
  }
}
