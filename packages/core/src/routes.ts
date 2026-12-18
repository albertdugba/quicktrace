import { inpOf } from './routes/inp'
import { routeKey } from './routes/route-key'
import { addInteraction, firstVisit, type RouteStats } from './routes/route-stats'
import { type NavigationTaggedEntry, observeEntries, watchHistory } from './routes/route-watchers'
import { supportsEntry } from './routes/support'

/**
 * Client-side route tracking for SPAs. Issues and per-page metrics are keyed
 * by route, so moving from /people to /people/42/edit starts a fresh tally.
 *
 * Works with any router: it listens to the History API, popstate and (where
 * available) the Navigation API. Dynamic segments are collapsed so
 * /people/42 and /people/97 are one page: /people/:id.
 */

export type { RouteStats }
export { inpOf, routeKey }

type Listener = (route: string, previous: string | undefined) => void

/** A soft navigation the browser reported: the route it went to and when. */
interface SoftNavigation {
  route: string
  start: number
}

const MAX_HISTORY = 200
const STATS_COALESCE_MS = 100

const idOf = (navigationId: string | number) => String(navigationId)

export class RouteTracker {
  private stats = new Map<string, RouteStats>()
  /** [startTime, route] in navigation order, for attributing late-arriving entries. */
  private history: Array<[number, string]> = []
  private listeners = new Set<Listener>()
  private visitCls = 0
  private restorers: Array<() => void> = []
  /** Soft navigation ids → route and start time (Chromium's Soft Navigations API). */
  private softNavigations = new Map<string, SoftNavigation>()
  /** Soft navigations that have seen an interaction (their LCP is final). */
  private inputAfter = new Set<string>()
  private statsTimer: ReturnType<typeof setTimeout> | undefined
  /** Whether routes come from the browser's soft-navigation entries. */
  readonly native: boolean

  constructor() {
    this.enter(routeKey(location.pathname), 0)
    this.restorers.push(...watchHistory(() => this.checkLocation()))

    // Where the browser supports soft navigations, it tells us exactly when each
    // client-side navigation started and tags later entries with its id. The
    // History patching above stays as a fallback and for an instant route change.
    this.native = supportsEntry('soft-navigation')
    const observers = [
      observeEntries('soft-navigation', (entry) => this.onSoftNavigation(entry)),
      // LCP for soft navigations: the largest paint after each client-side navigation.
      observeEntries('interaction-contentful-paint', (entry) => this.onSoftPaint(entry)),
    ]

    for (const disconnect of observers) if (disconnect) this.restorers.push(disconnect)
  }

  current(): string {
    return this.history[this.history.length - 1]![1]
  }

  /** When the current route was entered, on the performance timeline (0 for the page load). */
  startOfCurrent(): number {
    return this.history[this.history.length - 1]![0]
  }

  /**
   * The route an entry belongs to: by its soft-navigation id when the browser
   * provides one, otherwise by which route was active at its timestamp.
   */
  routeAt(time: number, navigationId?: string | number): string {
    const navigation = navigationId === undefined ? undefined : this.softNavigations.get(idOf(navigationId))
    if (navigation) return navigation.route

    for (let index = this.history.length - 1; index >= 0; index--) {
      if (this.history[index]![0] <= time) return this.history[index]![1]
    }

    return this.history[0]![1]
  }

  list(): RouteStats[] {
    return [...this.stats.values()].sort((left, right) => right.lastVisit - left.lastVisit)
  }

  get(route: string): RouteStats | undefined {
    return this.stats.get(route)
  }

  recordInteraction(time: number, duration: number, navigationId?: string | number) {
    this.markInputAfterNavigation(time, navigationId)

    const stats = this.stats.get(this.routeAt(time, navigationId))
    if (!stats) return

    addInteraction(stats, duration)
    this.emitStats()
  }

  recordShift(time: number, value: number, navigationId?: string | number) {
    const route = this.routeAt(time, navigationId)
    const stats = this.stats.get(route)
    if (!stats) return

    const isCurrentVisit = route === this.current()

    if (isCurrentVisit) this.visitCls += value
    stats.cls = Math.max(stats.cls, isCurrentVisit ? this.visitCls : stats.cls + value)
    this.emitStats()
  }

  recordLCP(value: number) {
    const stats = this.stats.get(this.history[0]![1])
    if (stats) stats.lcp = value
    this.emitStats()
  }

  onChange(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  stop() {
    for (const restore of this.restorers) restore()
  }

  private checkLocation() {
    const next = routeKey(location.pathname)
    if (next !== this.current()) this.enter(next, performance.now())
  }

  private onSoftNavigation(entry: NavigationTaggedEntry) {
    const route = routeKey(new URL(entry.name, location.href).pathname)
    this.softNavigations.set(idOf(entry.navigationId ?? ''), { route, start: entry.startTime })

    if (route === this.current()) this.refineStart(entry.startTime)
    else this.enter(route, entry.startTime)
  }

  private onSoftPaint(entry: NavigationTaggedEntry) {
    if (entry.navigationId === undefined) return

    const id = idOf(entry.navigationId)
    const navigation = this.softNavigations.get(id)
    const stats = navigation && this.stats.get(navigation.route)
    // Like LCP, it stops at the first input: later paints are responses to the user.
    if (!navigation || !stats || this.inputAfter.has(id)) return

    stats.lcp = Math.round(entry.startTime - navigation.start)
    stats.lcpSoft = true
    this.emitStats()
  }

  /** Marks the navigation an interaction happened after; its soft LCP is final from then on. */
  private markInputAfterNavigation(time: number, navigationId?: string | number) {
    if (navigationId !== undefined) {
      this.inputAfter.add(idOf(navigationId))
      return
    }

    // Without an id, attribute to the latest soft navigation into the current route.
    const route = this.routeAt(time)
    const latest = [...this.softNavigations.entries()].reverse().find(([, navigation]) => navigation.route === route)

    if (latest) this.inputAfter.add(latest[0])
  }

  private emitStats() {
    // Coalesce: stats change often, listeners only need the latest.
    this.statsTimer ??= setTimeout(() => {
      this.statsTimer = undefined
      for (const listener of this.listeners) listener(this.current(), this.current())
    }, STATS_COALESCE_MS)
  }

  /** A soft-navigation entry gives the real start (the click), earlier than our History patch saw. */
  private refineStart(time: number) {
    const last = this.history[this.history.length - 1]!
    if (this.history.length > 1 && time < last[0]) last[0] = time
  }

  private enter(route: string, time: number) {
    const previous = this.history.length ? this.current() : undefined

    this.history.push([time, route])
    if (this.history.length > MAX_HISTORY) this.history.splice(1, 1) // keep the initial load entry
    this.visitCls = 0

    const now = Date.now()
    const stats = this.stats.get(route)

    if (stats) {
      stats.visits++
      stats.lastVisit = now
    } else {
      this.stats.set(route, firstVisit(route, now))
    }

    for (const listener of this.listeners) listener(route, previous)
  }
}

let tracker: RouteTracker | undefined

export function routes(): RouteTracker {
  tracker ??= new RouteTracker()
  return tracker
}
