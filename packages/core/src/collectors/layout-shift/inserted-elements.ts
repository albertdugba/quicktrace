import { isOwnNode } from '../../dom'

interface InsertedElement {
  element: Element
  at: number
}

const MAX_REMEMBERED = 200
const REMEMBER_MS = 2000
const BEFORE_SHIFT_MS = 1000
const AFTER_SHIFT_MS = 50
const EDGE_TOLERANCE_PX = 2

export interface InsertionTracker {
  culpritFor: (moved: Element, movedRect: DOMRectReadOnly, time: number) => Element | undefined
  disconnect: () => void
}

function isAbove(element: Element, movedRect: DOMRectReadOnly): boolean {
  const rect = element.getBoundingClientRect()
  return rect.height > 0 && rect.bottom <= movedRect.top + EDGE_TOLERANCE_PX
}

const isUnrelated = (element: Element, moved: Element) =>
  element.isConnected && !element.contains(moved) && !moved.contains(element)

/** Remembers recently inserted elements. */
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
