const spans: Array<[number, number]> = []
let hiddenSince: number | undefined
let installed = false

export function trackVisibility(): void {
  if (installed || typeof document === 'undefined') return

  installed = true
  // Chromium records visibility changes from before Quicktrace loaded.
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
