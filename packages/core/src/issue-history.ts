import type { Issue } from '@quicktrace/protocol'
import { gestureDuring } from './fix-check/interactions'
import type { Gesture } from './fix-check/rules'
import { readSessionList, writeSessionList } from './session-json'
import type { IssueStore } from './store'

/** An issue measured before the page last reloaded. */
export interface PastIssue {
  issue: Issue
  /** The interaction it happened inside, worked out while its element still existed. */
  during?: Gesture
}

export interface IssueHistory {
  /** Issues from earlier page loads that have not been measured again since. */
  list: () => PastIssue[]
  get: (id: string) => PastIssue | undefined
  forget: (id: string) => void
  stop: () => void
}

const KEY = 'quicktrace:issues'
const MAX_PAST_ISSUES = 50
const MAX_AGE_MS = 60 * 60 * 1000

/** What to keep for the next page load: this load's issues, then older ones not measured again, newest first. */
export function mergeHistory(current: PastIssue[], past: PastIssue[], now: number): PastIssue[] {
  const measuredAgain = new Set(current.map(({ issue }) => issue.id))

  return [...current, ...past.filter(({ issue }) => !measuredAgain.has(issue.id))]
    .filter(({ issue }) => now - issue.lastSeen < MAX_AGE_MS)
    .sort((left, right) => right.issue.lastSeen - left.issue.lastSeen)
    .slice(0, MAX_PAST_ISSUES)
}

/**
 * Keeps issues across reloads of the tab: an agent's edit often reloads the
 * page before the agent asks to verify it. Saved only as the page goes away, so
 * measuring costs nothing extra.
 */
export function createIssueHistory(store: IssueStore): IssueHistory {
  const past = new Map(
    readSessionList(KEY)
      .filter(isPastIssue)
      .map((entry) => [entry.issue.id, entry]),
  )

  function save(): void {
    const current = store.list().map((issue) => ({ issue, during: gestureDuring(issue.at) }))
    writeSessionList(KEY, mergeHistory(current, [...past.values()], Date.now()))
  }

  const unsubscribe = store.subscribe((event) => {
    if (event.type === 'cleared') past.clear()
    if (event.type === 'removed') past.delete(event.id)
  })

  addEventListener('pagehide', save)

  return {
    list: () => [...past.values()].filter(({ issue }) => !store.get(issue.id)),
    get: (id) => past.get(id),
    forget: (id) => {
      past.delete(id)
    },
    stop() {
      unsubscribe()
      removeEventListener('pagehide', save)
    },
  }
}

function isPastIssue(value: unknown): value is PastIssue {
  if (typeof value !== 'object' || value === null) return false

  const issue = (value as Partial<PastIssue>).issue
  return typeof issue?.id === 'string' && typeof issue.fingerprint === 'string' && typeof issue.lastSeen === 'number'
}
