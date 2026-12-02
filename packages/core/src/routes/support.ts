/** Returns whether the browser can observe a Performance Entry type. */
export function supportsEntry(type: string): boolean {
  return typeof PerformanceObserver !== 'undefined' && !!PerformanceObserver.supportedEntryTypes?.includes(type)
}
