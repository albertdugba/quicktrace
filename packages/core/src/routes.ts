/**
 * Client-side route tracking for SPAs. Issues and per-page metrics are keyed
 * by route, so moving from /people to /people/42/edit starts a fresh tally.
 *
 * Works with any router: it listens to the History API, popstate and (where
 * available) the Navigation API. Dynamic segments are collapsed so
 * /people/42 and /people/97 are one page: /people/:id.
 */

export interface RouteStats {
  route: string
  visits: number
  /** Worst interaction latency seen on this route. */
  worstInteraction: number
  /**
   * INP for the route, computed like the metric: the worst interaction after
   * ignoring one for every 50 (≈ p98). Interactions under 16ms aren't reported
   * by the browser, so the count can be low on fast pages.
   */
  inp: number
  interactions: number
  /** The 10 longest interaction durations, longest first. */
  longest: number[]
  /** Unexpected layout shift accumulated during the worst visit. */
  cls: number
  /**
   * LCP: from the first page load, or (with soft navigations) measured from the
   * client-side navigation that opened this route.
   */
  lcp?: number
  /** True when lcp came from a soft navigation rather than the initial load. */
  lcpSoft?: boolean
  firstSeen: number
  lastVisit: number
}

type Listener = (route: string, previous: string | undefined) => void

// Soft-navigation entries are plain PerformanceEntries: name is the URL, and
// navigationId (already in the DOM types) links later entries to them.
type SoftNavigationEntry = PerformanceEntry

/** Like loaf's supports(), but safe to call before observers are created. */
function supportsEntry(type: string): boolean {
  return typeof PerformanceObserver !== 'undefined' && !!PerformanceObserver.supportedEntryTypes?.includes(type)
}

const ID_SEGMENT = /^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-z]{16,}|[0-9a-f]{12,})$/i

/** INP from the longest interactions (sorted, longest first) and the total count. */
export function inpOf(longest: number[], count: number): number {
  if (!longest.length) return 0
  return longest[Math.min(longest.length - 1, Math.min(9, Math.floor(count / 50)))]!
}

export function routeKey(pathname: string): string {
  const segments = pathname.split('/').map((s) => (s && ID_SEGMENT.test(s) && /\d/.test(s) ? ':id' : s))
  const key = segments.join('/').replace(/\/+$/, '')
  return key || '/'
}

export class RouteTracker {
  private stats = new Map<string, RouteStats>()
  /** [startTime, route] in navigation order, for attributing late-arriving entries. */
  private history: Array<[number, string]> = []
  private listeners = new Set<Listener>()
  private visitCls = 0
  private restore: Array<() => void> = []
  /** Soft navigation ids → route and start time (Chromium's Soft Navigations API). */
  private navs = new Map<string, { route: string; start: number }>()
  /** Whether routes come from the browser's soft-navigation entries. */
  readonly native: boolean

  constructor() {
    this.enter(routeKey(location.pathname), 0)
    const check = () => {
      const next = routeKey(location.pathname)
      if (next !== this.current()) this.enter(next, performance.now())
    }

    for (const method of ['pushState', 'replaceState'] as const) {
      const original = history[method]
      history[method] = function (this: History, ...args: Parameters<History['pushState']>) {
        const result = original.apply(this, args)
        queueMicrotask(check)
        return result
      }
      this.restore.push(() => (history[method] = original))
    }
    addEventListener('popstate', check)
    this.restore.push(() => removeEventListener('popstate', check))

    const nav = (globalThis as { navigation?: EventTarget }).navigation
    if (nav) {
      nav.addEventListener('navigatesuccess', check)
      this.restore.push(() => nav.removeEventListener('navigatesuccess', check))
    }

    // Where the browser supports soft navigations, it tells us exactly when each
    // client-side navigation started and tags later entries with its id. The
    // History patching above stays as a fallback and for an instant route change.
    this.native = supportsEntry('soft-navigation')
    if (this.native) {
      const po = new PerformanceObserver((list) => {
        for (const e of list.getEntries() as SoftNavigationEntry[]) {
          const route = routeKey(new URL(e.name, location.href).pathname)
          this.navs.set(String(e.navigationId), { route, start: e.startTime })
          if (route === this.current()) this.refineStart(e.startTime)
          else this.enter(route, e.startTime)
        }
      })
      po.observe({ type: 'soft-navigation', buffered: true })
      this.restore.push(() => po.disconnect())
    }
    if (supportsEntry('interaction-contentful-paint')) {
      // LCP for soft navigations: the largest paint after each client-side navigation.
      const po = new PerformanceObserver((list) => {
        for (const e of list.getEntries() as Array<PerformanceEntry & { navigationId?: string | number }>) {
          const nav = e.navigationId === undefined ? undefined : this.navs.get(String(e.navigationId))
          const s = nav && this.stats.get(nav.route)
          if (!nav || !s) continue
          // Like LCP, it stops at the first input: later paints are responses to the user.
          if (this.inputAfter.has(String(e.navigationId))) continue
          s.lcp = Math.round(e.startTime - nav.start)
          s.lcpSoft = true
          this.emitStats()
        }
      })
      po.observe({ type: 'interaction-contentful-paint', buffered: true } as PerformanceObserverInit)
      this.restore.push(() => po.disconnect())
    }
  }

  current(): string {
    return this.history[this.history.length - 1]![1]
  }

  /**
   * The route an entry belongs to: by its soft-navigation id when the browser
   * provides one, otherwise by which route was active at its timestamp.
   */
  routeAt(time: number, navigationId?: string | number): string {
    if (navigationId !== undefined) {
      const nav = this.navs.get(String(navigationId))
      if (nav) return nav.route
    }
    for (let i = this.history.length - 1; i >= 0; i--) {
      if (this.history[i]![0] <= time) return this.history[i]![1]
    }
    return this.history[0]![1]
  }

  list(): RouteStats[] {
    return [...this.stats.values()].sort((a, b) => b.lastVisit - a.lastVisit)
  }

  get(route: string): RouteStats | undefined {
    return this.stats.get(route)
  }

  /** Soft navigations that have seen an interaction (their LCP is final). */
  private inputAfter = new Set<string>()

  recordInteraction(time: number, duration: number, navigationId?: string | number) {
    if (navigationId !== undefined) this.inputAfter.add(String(navigationId))
    else {
      // Without an id, attribute to the latest soft navigation into the current route.
      const latest = [...this.navs.entries()].reverse().find(([, n]) => n.route === this.routeAt(time))
      if (latest) this.inputAfter.add(latest[0])
    }
    const s = this.stats.get(this.routeAt(time, navigationId))
    if (!s) return
    s.interactions++
    s.worstInteraction = Math.max(s.worstInteraction, duration)
    s.longest = [...s.longest, duration].sort((a, b) => b - a).slice(0, 10)
    s.inp = inpOf(s.longest, s.interactions)
    this.emitStats()
  }

  recordShift(time: number, value: number, navigationId?: string | number) {
    const route = this.routeAt(time, navigationId)
    const s = this.stats.get(route)
    if (!s) return
    if (route === this.current()) this.visitCls += value
    s.cls = Math.max(s.cls, route === this.current() ? this.visitCls : s.cls + value)
    this.emitStats()
  }

  recordLCP(value: number) {
    const s = this.stats.get(this.history[0]![1])
    if (s) s.lcp = value
    this.emitStats()
  }

  onChange(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  stop() {
    this.restore.forEach((r) => r())
  }

  private statsTimer: ReturnType<typeof setTimeout> | undefined
  private emitStats() {
    // Coalesce: stats change often, listeners only need the latest.
    this.statsTimer ??= setTimeout(() => {
      this.statsTimer = undefined
      for (const l of this.listeners) l(this.current(), this.current())
    }, 100)
  }

  /** A soft-navigation entry gives the real start (the click), earlier than our History patch saw. */
  private refineStart(time: number) {
    const last = this.history[this.history.length - 1]!
    if (this.history.length > 1 && time < last[0]) last[0] = time
  }

  private enter(route: string, time: number) {
    const previous = this.history.length ? this.current() : undefined
    this.history.push([time, route])
    if (this.history.length > 200) this.history.splice(1, 1) // keep the initial load entry
    this.visitCls = 0
    const now = Date.now()
    const s = this.stats.get(route)
    if (s) {
      s.visits++
      s.lastVisit = now
    } else {
      this.stats.set(route, { route, visits: 1, worstInteraction: 0, inp: 0, interactions: 0, longest: [], cls: 0, firstSeen: now, lastVisit: now })
    }
    for (const l of this.listeners) l(route, previous)
  }
}

let tracker: RouteTracker | undefined

export function routes(): RouteTracker {
  tracker ??= new RouteTracker()
  return tracker
}
