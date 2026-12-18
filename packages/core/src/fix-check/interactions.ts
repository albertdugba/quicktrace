import type { FixCheck, Issue } from '@quicktrace/protocol'
import { gesture } from '../collectors/frames/events'
import { elementRef, isOwnNode } from '../dom'
import { recent } from '../recent'
import type { Gesture, InteractionSignal } from './rules'

const MAX_INTERACTIONS = 50

// Work batched after a handler (reflow sites flush on a timer) can end a little after the interaction.
const GESTURE_SLACK_MS = 50

/** The interaction the problem happened inside, if its element is still on the page. */
export function gestureDuring(at: Issue['at']): Gesture | undefined {
  if (!at) return undefined

  const interaction = recent.interactions.findLast(
    (candidate) => candidate.start <= at.start + GESTURE_SLACK_MS && at.start <= candidate.start + candidate.duration,
  )
  const target = interaction?.target.deref()
  if (!interaction || !target?.isConnected) return undefined

  const { selector, label } = elementRef(target)

  return { selector, label, gesture: gesture(interaction.name) }
}

function matches(target: Element, selector: string): boolean {
  try {
    return !!target.closest(selector)
  } catch {
    return false
  }
}

/** Selectors of the elements that waiting checks need the user to use again. */
function waitingSelectors(checks: Iterable<FixCheck>): string[] {
  return [...checks].flatMap((check) =>
    check.status === 'waiting' && 'selector' in check.trigger && check.trigger.selector ? [check.trigger.selector] : [],
  )
}

/** Records the user's recent clicks and key presses, and which waiting checks' elements they hit. */
export function createInteractionLog(currentPage: () => string, checks: () => Iterable<FixCheck>) {
  const interactions: InteractionSignal[] = []

  function record(event: Event): void {
    const target = event.target
    if (!(target instanceof Element) || isOwnNode(target)) return

    interactions.push({
      at: Date.now(),
      page: currentPage(),
      matchedSelectors: waitingSelectors(checks()).filter((selector) => matches(target, selector)),
    })
    if (interactions.length > MAX_INTERACTIONS) interactions.shift()
  }

  return { interactions, record }
}
