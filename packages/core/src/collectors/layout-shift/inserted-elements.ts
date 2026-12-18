import { isOwnNode } from '../../dom'

/** An element the page added, and when, kept to explain a shift that follows. */
interface InsertedElement {
  element: Element
  at: number
}

const MAX_REMEMBERED = 200
const REMEMBER_MS = 2000
// An insertion counts as the cause when it lands up to 1s before the shift, or just after it.
const BEFORE_SHIFT_MS = 1000
const AFTER_SHIFT_MS = 50
// Sub-pixel rounding lets an element sit a hair below the top of what it pushed.
const EDGE_TOLERANCE_PX = 2

export interface InsertionTracker {
  /** The latest element inserted shortly before the shift that sits above the moved element. */
  culpritFor: (moved: Element, movedRect: DOMRectReadOnly, time: number) => Element | undefined
  disconnect: () => void
}

function isAbove(element: Element, movedRect: DOMRectReadOnly): boolean {
  const rect = element.getBoundingClientRect()
  return rect.height > 0 && rect.bottom <= movedRect.top + EDGE_TOLERANCE_PX
}

const isUnrelated = (element: Element, moved: Element) =>
  element.isConnected && !element.contains(moved) && !moved.contains(element)

/**
 * Remembers recently inserted elements: content injected above what's already
 * painted is the most common cause of a shift, and the shift entry itself only
 * names what moved, not why.
 */
export function trackInsertions(): InsertionTracker {
  const inserted: InsertedElement[] = []

  function forget(now: number) {
    const isStale = () => inserted.length > MAX_REMEMBERED || now - inserted[0]!.at > REMEMBER_MS
    while (inserted.length && isStale()) inserted.shift()
  }

  const mutationObserver = new MutationObserver((records) => {
    const now = performance.now()
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof Element && !isOwnNode(node)) inserted.push({ element: node, at: now })
      }
    }
    forget(now)
  })

  mutationObserver.observe(document.documentElement, { childList: true, subtree: true })

  function culpritFor(moved: Element, movedRect: DOMRectReadOnly, time: number): Element | undefined {
    for (let index = inserted.length - 1; index >= 0; index--) {
      const { element, at } = inserted[index]!
      const isNearShift = at <= time + AFTER_SHIFT_MS && at >= time - BEFORE_SHIFT_MS
      if (isNearShift && isUnrelated(element, moved) && isAbove(element, movedRect)) return element
    }
    return undefined
  }

  return { culpritFor, disconnect: () => mutationObserver.disconnect() }
}
