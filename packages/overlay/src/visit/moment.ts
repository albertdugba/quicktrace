import type { Issue, TimelineInteraction, TimelineSnapshot, TimeSpan } from '@quicktrace/core'

// Event Timing reports an interaction's start a few ms before the work it caused; this joins the two.
const SLACK_MS = 50

/** When an issue happened on the performance timeline, if Quicktrace can tell. */
export function momentOf(issue: Issue, timeline: TimelineSnapshot): number | undefined {
  if (issue.at) return issue.at.start

  if (issue.resourceURL) {
    const path = resourcePath(issue.resourceURL)
    const load = timeline.loads.find((candidate) => resourcePath(candidate.url) === path)
    if (load) return load.start
  }
  if (issue.kind === 'slow-lcp') return timeline.largestPaint ?? issue.value

  return undefined
}

/** A URL's path without origin or query, so `/hero.png` and `http://host/hero.png?v=2` match. */
export function resourcePath(url: string): string {
  return url.replace(/^[a-z]+:\/\/[^/]+/i, '').split(/[?#]/)[0] || '/'
}

/** "8.9s": how far into the visit a moment fell, or undefined before it. */
export function sinceVisitStart(moment: number | undefined, visitStart: number): string | undefined {
  if (moment === undefined || moment < visitStart) return undefined
  return `${((moment - visitStart) / 1000).toFixed(1)}s`
}

/** The interaction an issue happened during, if any. */
export function interactionDuring(
  at: TimeSpan | undefined,
  interactions: TimelineInteraction[],
): TimelineInteraction | undefined {
  if (!at) return undefined
  return interactions.findLast(
    (interaction) =>
      interaction.start - SLACK_MS <= at.start && interaction.start + interaction.duration + SLACK_MS >= at.start,
  )
}

/** `Save settings` from `button "Save settings"`; the label itself when it has no quoted name. */
export function shortLabel(label: string): string {
  return /"(.+)"/.exec(label)?.[1] ?? label
}

/** 'right after you clicked "Resize boxes"', for the inspector's when line. */
export function interactionPhrase(interaction: TimelineInteraction): string {
  const name = shortLabel(interaction.label)

  if (interaction.gesture === 'keypress') return `while you typed in ${name}`
  if (interaction.gesture === 'click') return `right after you clicked “${name}”`

  return `during a ${interaction.gesture} on ${name}`
}
