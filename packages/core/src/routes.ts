import { inpOf } from './routes/inp'
import { routeKey } from './routes/route-key'
import { addInteraction, firstVisit, type RouteStats } from './routes/route-stats'
import { type NavigationTaggedEntry, observeEntries, watchHistory } from './routes/route-watchers'
import { supportsEntry } from './routes/support'

export type { RouteStats }
export { inpOf, routeKey }

type Listener = (route: string, previous: string | undefined) => void

interface SoftNavigation {
  route: string
  start: number
}

const MAX_HISTORY = 200
const STATS_COALESCE_MS = 100

const idOf = (navigationId: string | number) => String(navigationId)

export class RouteTracker {
  private stats = new Map<string, RouteStats>()
  private history: Array<[number, string]> = []
  private listeners = new Set<Listener>()
  private visitCls = 0
  private restorers: Array<() => void> = []
  private softNavigations = new Map<string, SoftNavigation>()
  private inputAfter = new Set<string>()
  private statsTimer: ReturnType<typeof setTimeout> | undefined
  readonly native: boolean

  constructor() {
    this.enter(routeKey(location.pathname), 0)
    this.restorers.push(...watchHistory(() => this.checkLocation()))

    this.native = supportsEntry('soft-navigation')
    const observers = [
      observeEntries('soft-navigation', (entry) => this.onSoftNavigation(entry)),
      observeEntries('interaction-contentful-paint', (entry) => this.onSoftPaint(entry)),
    ]

    for (const disconnect of observers) if (disconnect) this.restorers.push(disconnect)
  }

  current(): string {
    return this.history[this.history.length - 1]![1]
  }

  startOfCurrent(): number {
    return this.history[this.history.length - 1]![0]
  }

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
    if (!navigation || !stats || this.inputAfter.has(id)) return

    stats.lcp = Math.round(entry.startTime - navigation.start)
    stats.lcpSoft = true
    this.emitStats()
  }

  private markInputAfterNavigation(time: number, navigationId?: string | number) {
    if (navigationId !== undefined) {
      this.inputAfter.add(idOf(navigationId))
      return
    }

    const route = this.routeAt(time)
    const latest = [...this.softNavigations.entries()].reverse().find(([, navigation]) => navigation.route === route)

    if (latest) this.inputAfter.add(latest[0])
  }

  private emitStats() {
    this.statsTimer ??= setTimeout(() => {
      this.statsTimer = undefined
      for (const listener of this.listeners) listener(this.current(), this.current())
    }, STATS_COALESCE_MS)
  }

  private refineStart(time: number) {
    const last = this.history[this.history.length - 1]!
    if (this.history.length > 1 && time < last[0]) last[0] = time
  }

  private enter(route: string, time: number) {
    const previous = this.history.length ? this.current() : undefined

    this.history.push([time, route])
    if (this.history.length > MAX_HISTORY) this.history.splice(1, 1)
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
