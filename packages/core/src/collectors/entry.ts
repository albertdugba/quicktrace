/** Soft-navigation id on an entry (Chromium with soft navigations), if any. */
export function navigationIdOf(entry: PerformanceEntry): string | number | undefined {
  return (entry as { navigationId?: string | number }).navigationId
}
