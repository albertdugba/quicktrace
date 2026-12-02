import { ownerComponent } from './components'
import type { Issue, Rect } from '@quicktrace/protocol'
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

export interface StoreOptions {
  maxIssues?: number
  /** Called for every occurrence that is over budget (e.g. to draw it on a DevTools track). */
  onOccurrence?: (input: IssueInput & { severity: Issue['severity'] }) => void
  now?: () => number
}

export class IssueStore {
  private issues = new Map<string, Issue>()
  private byFingerprint = new Map<string, string>()
  private evidence = new Map<string, Evidence>()
  private ignored = new Set<string>()
  private listeners = new Set<(event: StoreEvent) => void>()
  private seq = 0
  private readonly max: number
  private readonly now: () => number
  private readonly onOccurrence?: StoreOptions['onOccurrence']

  constructor(options: StoreOptions = {}) {
    this.max = options.maxIssues ?? 200
    this.now = options.now ?? (() => Date.now())
    this.onOccurrence = options.onOccurrence
  }

  /** Records an observation. Returns the issue, or null when within budget or ignored. */
  report(raw: IssueInput, evidence?: Evidence): Issue | null {
    if (!raw.component && !raw.element?.component) {
      const owner = ownerComponent(raw)
      if (owner) raw = { ...raw, component: owner }
    }
    // The same problem on two routes is two issues; a heavy file is one issue wherever it loads.
    const global = raw.kind === 'heavy-resource' || raw.kind === 'render-blocking'
    const input = global ? raw : { ...raw, fingerprint: `${raw.page}|${raw.fingerprint}` }
    if (this.ignored.has(input.fingerprint)) return null
    const severity = rate(input.value, input.threshold)
    if (!severity) return null
    this.onOccurrence?.({ ...input, severity })

    const now = this.now()
    const existingId = this.byFingerprint.get(input.fingerprint)
    const existing = existingId ? this.issues.get(existingId) : undefined

    if (existing) {
      // Ties refresh the evidence too: a later repeat may carry better attribution.
      const worse = input.value >= existing.value
      const updated: Issue = worse
        ? { ...existing, ...input, page: existing.page, severity, lastSeen: now, count: existing.count + 1 }
        : { ...existing, lastSeen: now, count: existing.count + 1 }
      this.issues.set(existing.id, updated)
      if (worse && evidence) this.evidence.set(existing.id, evidence)
      this.emit({ type: 'updated', issue: updated })
      return updated
    }

    const issue: Issue = {
      ...input,
      id: `qt_${(++this.seq).toString(36)}`,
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
    return refs.map((r) => r.deref()).filter((el): el is Element => !!el?.isConnected)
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

  private evictOverflow(): void {
    if (this.issues.size <= this.max) return
    const oldest = [...this.issues.values()].sort((a, b) => a.lastSeen - b.lastSeen)[0]
    if (oldest) this.remove(oldest.id)
  }

  private emit(event: StoreEvent): void {
    for (const listener of this.listeners) listener(event)
  }
}
