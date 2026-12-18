/**
 * When the page was hidden. A hidden page doesn't paint, so an interaction that
 * overlaps a hidden period gets a "next paint" far in the future (seconds, not
 * milliseconds). Those latencies measure the tab switch, not the code.
 */
const spans: Array<[number, number]> = []
let hiddenSince: number | undefined
let installed = false

export function trackVisibility(): void {
  if (installed || typeof document === 'undefined') return

  installed = true
  // Chromium records visibility changes from page start, so we see the ones
  // that happened before Quicktrace loaded.
  for (const entry of performance.getEntriesByType?.('visibility-state') ?? []) {
    if (entry.name === 'hidden') hiddenSince ??= entry.startTime
    else if (hiddenSince !== undefined) {
      spans.push([hiddenSince, entry.startTime])
      hiddenSince = undefined
    }
  }
  if (document.visibilityState === 'hidden') hiddenSince ??= 0
  else hiddenSince = undefined
  addEventListener(
    'visibilitychange',
    () => {
      const now = performance.now()
      if (document.visibilityState === 'hidden') hiddenSince ??= now
      else if (hiddenSince !== undefined) {
        spans.push([hiddenSince, now])
        if (spans.length > 100) spans.shift()
        hiddenSince = undefined
      }
    },
    true,
  )
}

/** Whether the page was hidden at any point between start and end. */
export function wasHidden(start: number, end: number): boolean {
  if (hiddenSince !== undefined && hiddenSince <= end) return true
  return spans.some(([spanStart, spanEnd]) => spanStart <= end && spanEnd >= start)
}
