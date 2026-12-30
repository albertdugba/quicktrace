import type { Issue } from '@quicktrace/protocol'
import { gestureDuring } from './fix-check/interactions'
import type { Gesture } from './fix-check/rules'
import { readSessionList, writeSessionList } from './session-json'
import type { IssueStore } from './store'

export interface PastIssue {
  issue: Issue
  during?: Gesture
}

export interface IssueHistory {
  list: () => PastIssue[]
  get: (id: string) => PastIssue | undefined
  forget: (id: string) => void
  stop: () => void
}

const KEY = 'quicktrace:issues'
const MAX_PAST_ISSUES = 50
const MAX_AGE_MS = 60 * 60 * 1000

/** What to keep for the next page load. */
export function mergeHistory(current: PastIssue[], past: PastIssue[], now: number): PastIssue[] {
  const measuredAgain = new Set(current.map(({ issue }) => issue.id))

  return [...current, ...past.filter(({ issue }) => !measuredAgain.has(issue.id))]
    .filter(({ issue }) => now - issue.lastSeen < MAX_AGE_MS)
    .sort((left, right) => right.issue.lastSeen - left.issue.lastSeen)
    .slice(0, MAX_PAST_ISSUES)
}

/** Keeps issues across reloads of the tab. */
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
