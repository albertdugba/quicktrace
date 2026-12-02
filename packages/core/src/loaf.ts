/**
 * Long Animation Frames API types. Declared here because not every TypeScript
 * DOM lib ships them yet. Chromium 123+.
 */
export interface LoAFScript {
  invoker: string
  invokerType: string
  sourceURL: string
  sourceFunctionName: string
  sourceCharPosition: number
  duration: number
  startTime: number
  forcedStyleAndLayoutDuration: number
  // Newer LoAF fields (2026 spec): feature-detected, absent in older Chromium.
  forcedStyleDuration?: number
  forcedLayoutDuration?: number
  sourceLine?: number
  sourceColumn?: number
}

export interface LoAFEntry extends PerformanceEntry {
  readonly blockingDuration: number
  readonly renderStart: number
  readonly styleAndLayoutStart: number
  readonly scripts: readonly LoAFScript[]
}

export interface EventTimingEntry extends PerformanceEntry {
  readonly interactionId: number
  readonly processingStart: number
  readonly processingEnd: number
  readonly target: Node | null
  /** Newer spec field: a selector for the target, kept even after the node is removed. */
  readonly targetSelector?: string
}

export interface LayoutShiftEntry extends PerformanceEntry {
  readonly value: number
  readonly hadRecentInput: boolean
  readonly sources: ReadonlyArray<{
    node: Node | null
    previousRect: DOMRectReadOnly
    currentRect: DOMRectReadOnly
  }>
}

export interface LCPEntry extends PerformanceEntry {
  readonly element: Element | null
  readonly url: string
  readonly size: number
  readonly renderTime: number
  readonly loadTime: number
}

export interface ResourceEntry extends PerformanceResourceTiming {
  readonly renderBlockingStatus?: 'blocking' | 'non-blocking'
}

export function supports(type: string): boolean {
  return typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes(type)
}
