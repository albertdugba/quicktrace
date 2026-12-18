import { supportsEntry } from './support'

/** An entry that names the soft navigation it belongs to. */
export type NavigationTaggedEntry = PerformanceEntry & { navigationId?: string | number }

type Unsubscribe = () => void

/** Calls `onChange` after every History API change, back/forward, and Navigation API success. */
export function watchHistory(onChange: () => void): Unsubscribe[] {
  const restorers: Unsubscribe[] = []

  for (const method of ['pushState', 'replaceState'] as const) {
    const original = history[method]
    history[method] = function (this: History, ...args: Parameters<History['pushState']>) {
      const result = original.apply(this, args)
      queueMicrotask(onChange)
      return result
    }
    restorers.push(() => {
      history[method] = original
    })
  }

  addEventListener('popstate', onChange)
  restorers.push(() => removeEventListener('popstate', onChange))

  const navigation = (globalThis as { navigation?: EventTarget }).navigation

  if (navigation) {
    navigation.addEventListener('navigatesuccess', onChange)
    restorers.push(() => navigation.removeEventListener('navigatesuccess', onChange))
  }

  return restorers
}

/** Observes one buffered entry type, if the browser supports it. */
export function observeEntries(type: string, onEntry: (entry: NavigationTaggedEntry) => void): Unsubscribe | undefined {
  if (!supportsEntry(type)) return undefined

  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) onEntry(entry)
  })

  observer.observe({ type, buffered: true } as PerformanceObserverInit)

  return () => observer.disconnect()
}
