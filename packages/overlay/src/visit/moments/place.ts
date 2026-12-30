import type { FixCheck, Issue, TimelineInteraction, TimelineSnapshot } from '@quicktrace/core'
import { interactionDuring, momentOf, shortLabel } from '../moment'

export interface Place {
  key: string
  type: 'opening' | 'typing' | 'interaction' | 'later'
  page: string
  name: string
  at?: number
}

export interface Visit {
  timeline: TimelineSnapshot
  page: string
  visitStart: number
}

const LOAD_ONLY = new Set<Issue['kind']>(['slow-lcp', 'render-blocking'])
const LOAD_KINDS = new Set<Issue['kind']>([...LOAD_ONLY, 'heavy-resource', 'oversized-image'])
const OPENING_MS = 5000
const AFTER_INPUT_MS = 500

export function placeOf(issue: Issue, visit: Visit): Place {
  if (LOAD_ONLY.has(issue.kind)) return openingPlace(issue.page)
  if (issue.kind === 'slow-interaction' && issue.element) {
    const { selector, label } = issue.element
    return interactionPlace(issue.page, String(issue.details.event ?? 'click'), selector, label, issue.at?.start)
  }

  const time = momentOf(issue, visit.timeline)
  const interaction = time === undefined ? undefined : interactionBehind(time, visit.timeline.interactions)
  if (interaction && !openedThePage(interaction, issue, visit)) {
    const { selector, label, start } = interaction
    const gesture = cameFromTyping(issue) ? 'input' : interaction.gesture
    return interactionPlace(issue.page, gesture, selector ?? label, label, start)
  }
  if (cameFromTyping(issue)) return interactionPlace(issue.page, 'input', '', '', time)
  if (isOpeningWork(issue, time, visit)) return openingPlace(issue.page)

  return laterPlace(issue.page, time)
}

export function placeOfCheck(check: FixCheck): Place {
  const { trigger, page } = check
  if (trigger.type === 'load') return openingPlace(page)
  if (trigger.type === 'interaction') return interactionPlace(page, trigger.gesture, trigger.selector, trigger.label)
  return laterPlace(page)
}

const openingPlace = (page: string): Place => ({
  key: `${page}|opening`,
  type: 'opening',
  page,
  name: `Opening ${page}`,
})

const laterPlace = (page: string, at?: number): Place => ({
  key: `${page}|later`,
  type: 'later',
  page,
  name: 'On its own',
  at,
})

function interactionPlace(page: string, event: string, selector: string, label: string, at?: number): Place {
  const gesture = gestureOf(event)
  const keyGesture = isField(label) ? 'field' : gesture
  const type = gesture === 'typing' ? 'typing' : 'interaction'
  return { key: `${page}|${keyGesture}|${selector}`, type, page, name: nameOf(gesture, label), at }
}

function gestureOf(event: string): string {
  if (event.startsWith('key') || event === 'input') return 'typing'
  if (event === 'click' || event.startsWith('pointer') || event.startsWith('mouse')) return 'click'
  return event
}

const isField = (label: string) => /^(input|textarea|select)\b/.test(label)

const UNNAMED = 'element'

function nameOf(gesture: string, label: string): string {
  const target = label && label !== UNNAMED && `“${shortLabel(label)}”`
  if (gesture === 'typing') {
    if (!target) return 'Typing'
    return isField(label) ? `Typing in ${target}` : `Pressing a key on ${target}`
  }
  if (!target) return gesture === 'click' ? 'Clicking on the page' : 'Interacting with the page'
  if (gesture === 'click') return isField(label) ? `Using ${target}` : `Clicking ${target}`
  return `${gesture[0]?.toUpperCase() ?? ''}${gesture.slice(1)} on ${target}`
}

function interactionBehind(time: number, interactions: TimelineInteraction[]): TimelineInteraction | undefined {
  const during = interactionDuring({ start: time, end: time }, interactions)
  if (during) return during
  return interactions.findLast(({ start, duration }) => start <= time && time - (start + duration) <= AFTER_INPUT_MS)
}

function openedThePage(interaction: TimelineInteraction, issue: Issue, visit: Visit): boolean {
  return issue.page === visit.page && visit.visitStart > 0 && interaction.start <= visit.visitStart
}

function cameFromTyping(issue: Issue): boolean {
  const invokers = [String(issue.details.invoker ?? ''), ...(issue.scripts ?? []).map((script) => script.invoker)]
  return invokers.some((invoker) => /\.on(input|beforeinput|key\w+)$/.test(invoker))
}

function isOpeningWork(issue: Issue, time: number | undefined, visit: Visit): boolean {
  if (LOAD_KINDS.has(issue.kind) && time === undefined) return true
  if (issue.details.cause === 'mount' || issue.details.cause === 'initial') return true
  if (issue.page !== visit.page || time === undefined) return LOAD_KINDS.has(issue.kind)
  const opened = Math.max(visit.visitStart + OPENING_MS, visit.timeline.largestPaint ?? 0)
  return time >= visit.visitStart && time <= opened
}
