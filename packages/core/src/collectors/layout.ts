import { elementRef, isOwnNode, toRect } from '../dom'
import type { LayoutShiftEntry, LCPEntry } from '../loaf'
import { supports } from '../loaf'
import { recent } from '../recent'
import { routes } from '../routes'
import { withElementSnippet } from '../sourcemap'
import type { CollectorContext } from './context'
import { navIdOf } from './entry'

/** Element labels start with their component (`<News> div.card`); drop it when the title names it. */
const bare = (label: string) => label.replace(/^<[^>]+>\s*/, '')

/** Individual layout shifts, with every node that moved and where it moved. */
export function collectLayoutShifts(ctx: CollectorContext): () => void {
  if (!supports('layout-shift')) return () => {}

  // Remember recently inserted elements: content injected above what's already
  // painted is the most common cause of a shift, and the shift entry itself
  // only names what moved, not why.
  const inserted: Array<{ el: Element; at: number }> = []
  const mo = new MutationObserver((records) => {
    const now = performance.now()
    for (const r of records)
      for (const n of r.addedNodes) if (n instanceof Element && !isOwnNode(n)) inserted.push({ el: n, at: now })
    while (inserted.length && (inserted.length > 200 || now - inserted[0]!.at > 2000)) inserted.shift()
  })
  mo.observe(document.documentElement, { childList: true, subtree: true })

  /** The latest element inserted shortly before the shift that sits above the biggest mover. */
  function culpritFor(moved: Element, rect: DOMRectReadOnly, time: number): Element | undefined {
    for (let i = inserted.length - 1; i >= 0; i--) {
      const { el, at } = inserted[i]!
      if (at > time + 50 || at < time - 1000) continue
      if (!el.isConnected || el.contains(moved) || moved.contains(el)) continue
      const r = el.getBoundingClientRect()
      if (r.height > 0 && r.bottom <= rect.top + 2) return el
    }
    return undefined
  }

  const po = new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as LayoutShiftEntry[]) {
      if (entry.hadRecentInput) continue
      routes().recordShift(entry.startTime, entry.value, navIdOf(entry))
      const sources = entry.sources.filter(
        // <body>/<html> "moving" is a viewport change, not something to fix.
        (s): s is typeof s & { node: Element } =>
          s.node instanceof Element &&
          s.node !== document.body &&
          s.node !== document.documentElement &&
          !isOwnNode(s.node),
      )
      if (!sources.length) continue
      recent.addShift({ start: entry.startTime, value: entry.value, nodes: sources.map((s) => new WeakRef(s.node)) })

      // The biggest mover is the headline element.
      const ranked = [...sources].sort(
        (a, b) => b.currentRect.width * b.currentRect.height - a.currentRect.width * a.currentRect.height,
      )
      const refs = ranked.map((s) => elementRef(s.node))
      const dy = Math.round(ranked[0]!.currentRect.y - ranked[0]!.previousRect.y)
      const evidence = {
        elements: ranked.map((s) => new WeakRef(s.node)),
        shifts: ranked.map((s) => ({
          previous: toRect(s.previousRect),
          current: toRect(s.currentRect),
          scrollX,
          scrollY,
        })),
      }

      const culpritEl = culpritFor(ranked[0]!.node, ranked[0]!.currentRect, entry.startTime)
      void Promise.all([
        withElementSnippet(refs[0]!),
        culpritEl ? withElementSnippet(elementRef(culpritEl)) : undefined,
      ]).then(([main, culprit]) =>
        ctx.store.report(
          {
            fingerprint: `layout-shift|${main.selector}`,
            kind: 'layout-shift',
            title: culprit
              ? culprit.component && culprit.component !== main.component
                ? `<${culprit.component}> inserted above ${main.component ? `<${main.component}>` : main.label} shifted the layout`
                : `${bare(culprit.label)} inserted above ${bare(main.label)}${main.component ? ` in <${main.component}>` : ''} shifted the layout`
              : `Layout shift moved ${main.component ? `<${main.component}>` : main.label}`,
            culprit,
            callSite: culprit?.source
              ? { functionName: culprit.component ?? culprit.label, source: culprit.source }
              : undefined,
            value: Number(entry.value.toFixed(4)),
            unit: 'score',
            threshold: ctx.thresholds['layout-shift'],
            page: routes().routeAt(entry.startTime, navIdOf(entry)),
            element: main,
            relatedElements: refs.slice(1),
            at: { start: entry.startTime, end: entry.startTime + 2 },
            details: {
              movedElements: refs.length,
              verticalMovePx: dy,
              atMs: Math.round(entry.startTime),
              ...(culprit ? { cause: 'inserted-above' } : {}),
            },
          },
          evidence,
        ),
      )
    }
  })
  po.observe({ type: 'layout-shift', buffered: true })
  return () => {
    po.disconnect()
    mo.disconnect()
  }
}

/** Reports the final LCP element once the user first interacts or hides the page. */
export function collectLCP(ctx: CollectorContext): () => void {
  if (!supports('largest-contentful-paint')) return () => {}

  let latest: LCPEntry | undefined
  let done = false
  const po = new PerformanceObserver((list) => {
    // Quicktrace's own UI (the mascot image) can be a paint candidate on light
    // pages; it must never stand in for the app's largest paint.
    const entries = (list.getEntries() as LCPEntry[]).filter((e) => !isOwnNode(e.element))
    latest = entries[entries.length - 1] ?? latest
  })
  po.observe({ type: 'largest-contentful-paint', buffered: true })

  const finalize = () => {
    if (done || !latest) return
    done = true
    po.disconnect()
    const el = latest.element
    routes().recordLCP(latest.startTime)
    void (el ? withElementSnippet(elementRef(el)) : Promise.resolve(undefined)).then((ref) => report(ref, el))
  }

  const report = (ref: ReturnType<typeof elementRef> | undefined, el: Element | null) => {
    if (!latest) return
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const resource = latest.url
      ? (performance.getEntriesByName(latest.url)[0] as PerformanceResourceTiming | undefined)
      : undefined
    ctx.store.report(
      {
        fingerprint: `slow-lcp|${location.pathname}|${ref?.selector ?? 'unknown'}`,
        kind: 'slow-lcp',
        title: ref ? `Largest paint is ${ref.label}` : 'Largest paint was slow',
        value: Math.round(latest.startTime),
        unit: 'ms',
        threshold: ctx.thresholds['slow-lcp'],
        page: routes().routeAt(0),
        element: ref,
        resourceURL: latest.url || undefined,
        details: {
          ttfb: nav ? Math.round(nav.responseStart) : 0,
          resourceLoad: resource ? Math.round(resource.responseEnd - resource.startTime) : 0,
          isImage: !!latest.url,
        },
      },
      el ? { elements: [new WeakRef(el)] } : undefined,
    )
  }

  const opts = { once: true, capture: true } as const
  addEventListener('pointerdown', finalize, opts)
  addEventListener('keydown', finalize, opts)
  document.addEventListener('visibilitychange', finalize, opts)
  // Dev sessions often never "end", so also settle after the page goes quiet.
  const timer = setTimeout(finalize, 5000)

  return () => {
    clearTimeout(timer)
    po.disconnect()
  }
}
