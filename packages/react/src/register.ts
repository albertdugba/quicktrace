import type { Quicktrace } from '@quicktrace/core'
import { commits } from './commit-log'
import type { Watch } from './model'
import { commitCost, merge, rank, toSummary } from './summary'

// One frame of slack: a commit can land just after the interaction's window closes.
const WINDOW_SLACK_MS = 16
// Ignore trivial commits (a ticking clock elsewhere on the page) so they don't drown the signal.
const TRIVIAL_COMMIT_MS = 1

let isRegistered = false

/** Makes React's renders available to Quicktrace: by time window, and per watched element. */
export function registerRenderSource(qt: Quicktrace, watches: Set<Watch>) {
  if (isRegistered) return
  isRegistered = true

  qt.addRenderSource({
    rendersBetween(start, end) {
      const inWindow = commits.filter(
        (commit) => commit.at >= start && commit.at <= end + WINDOW_SLACK_MS && commitCost(commit) >= TRIVIAL_COMMIT_MS,
      )
      return rank(merge(inWindow.flatMap((commit) => commit.aggregates))).map(toSummary)
    },

    watch(element) {
      const watch: Watch = { element, byName: new Map(), commits: 0 }
      watches.add(watch)
      return {
        report: () => ({ commits: watch.commits, renders: rank([...watch.byName.values()]).map(toSummary) }),
        stop: () => watches.delete(watch),
      }
    },
  })
}
