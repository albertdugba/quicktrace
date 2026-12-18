import type { ElementRef } from '@quicktrace/protocol'
import { elementRef, isOwnNode } from '../dom'
import type { LCPEntry } from '../loaf'
import { supports } from '../loaf'
import { routes } from '../routes'
import { withElementSnippet } from '../sourcemap'
import type { CollectorContext } from './context'

// Dev sessions often never "end", so also settle after the page goes quiet.
const SETTLE_AFTER_MS = 5000

function loadBreakdown(entry: LCPEntry) {
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const resource = entry.url
    ? (performance.getEntriesByName(entry.url)[0] as PerformanceResourceTiming | undefined)
    : undefined

  return {
    ttfb: navigation ? Math.round(navigation.responseStart) : 0,
    resourceLoad: resource ? Math.round(resource.responseEnd - resource.startTime) : 0,
    isImage: !!entry.url,
  }
}

function reportLCP(context: CollectorContext, entry: LCPEntry, ref: ElementRef | undefined) {
  context.store.report(
    {
      fingerprint: `slow-lcp|${location.pathname}|${ref?.selector ?? 'unknown'}`,
      kind: 'slow-lcp',
      title: ref ? `Largest paint is ${ref.label}` : 'Largest paint was slow',
      value: Math.round(entry.startTime),
      unit: 'ms',
      threshold: context.thresholds['slow-lcp'],
      page: routes().routeAt(0),
      element: ref,
      resourceURL: entry.url || undefined,
      details: loadBreakdown(entry),
    },
    entry.element ? { elements: [new WeakRef(entry.element)] } : undefined,
  )
}

/** Reports the final LCP element once the user first interacts or hides the page. */
export function collectLCP(context: CollectorContext): () => void {
  if (!supports('largest-contentful-paint')) return () => {}

  let latest: LCPEntry | undefined
  let isDone = false

  const paintObserver = new PerformanceObserver((list) => {
    // Quicktrace's own UI (the mascot image) can be a paint candidate on light
    // pages; it must never stand in for the app's largest paint.
    const entries = (list.getEntries() as LCPEntry[]).filter((entry) => !isOwnNode(entry.element))
    latest = entries[entries.length - 1] ?? latest
  })

  paintObserver.observe({ type: 'largest-contentful-paint', buffered: true })

  async function finalize() {
    if (isDone || !latest) return

    isDone = true
    paintObserver.disconnect()

    const entry = latest

    routes().recordLCP(entry.startTime)

    const ref = entry.element ? await withElementSnippet(elementRef(entry.element)) : undefined

    reportLCP(context, entry, ref)
  }

  const once = { once: true, capture: true } as const
  const settle = () => void finalize()

  addEventListener('pointerdown', settle, once)
  addEventListener('keydown', settle, once)
  document.addEventListener('visibilitychange', settle, once)
  const timer = setTimeout(settle, SETTLE_AFTER_MS)

  return () => {
    clearTimeout(timer)
    paintObserver.disconnect()
  }
}
