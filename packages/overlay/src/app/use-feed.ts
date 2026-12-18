import type { Quicktrace } from '@quicktrace/core'
import { useEffect, useRef } from 'preact/hooks'
import type { HighlightLayer } from '../highlights'
import { usePulse, useTransient } from './use-pulse'
import { useSubscription } from './use-subscription'

const SCAN_MS = 1400
const TOAST_MS = 2800

export interface RouteToast {
  route: string
  key: number
}

interface FeedOptions {
  isLive: boolean
  onActivity: () => void
}

/** Everything Quicktrace reports, as state, plus the short-lived signals the dock shows when it changes. */
export function useFeed(qt: Quicktrace, layer: HighlightLayer, { isLive, onActivity }: FeedOptions) {
  const issues = useSubscription(() => qt.store.list(), qt.store.subscribe.bind(qt.store), [qt])
  const frames = useSubscription(qt.thread.list, qt.thread.subscribe, [qt])
  const vitals = useSubscription(qt.vitals, qt.onVitals, [qt])
  const capabilities = useSubscription(qt.capabilities, qt.onCapabilities, [qt])
  const fixChecks = useSubscription(qt.fixChecks.list, qt.fixChecks.subscribe, [qt])
  const timeline = useSubscription(qt.timeline.snapshot, qt.timeline.subscribe, [qt])
  const agentCall = useSubscription(qt.agent.latest, qt.agent.subscribe, [qt])
  const routes = useSubscription(() => qt.routes.list(), qt.routes.onChange.bind(qt.routes), [qt])
  const currentRoute = useSubscription(() => qt.routes.current(), qt.routes.onChange.bind(qt.routes), [qt])
  const visitStart = useSubscription(() => qt.routes.startOfCurrent(), qt.routes.onChange.bind(qt.routes), [qt])

  const [isScanning, scan] = usePulse(SCAN_MS)
  const [toast, setToast] = useTransient<RouteToast>(TOAST_MS)

  // Read through refs so the subscriptions don't restart when these change.
  const latest = useRef({ isLive, onActivity, scan, setToast })

  latest.current = { isLive, onActivity, scan, setToast }

  useEffect(
    () =>
      qt.store.subscribe((event) => {
        latest.current.onActivity()
        if (event.type !== 'added' && event.type !== 'updated') return

        if (latest.current.isLive) layer.flash(event.issue)
        latest.current.scan()
      }),
    [qt, layer],
  )

  useEffect(
    () =>
      qt.routes.onChange((route, previous) => {
        latest.current.onActivity()
        if (!previous || route === previous) return

        latest.current.setToast({ route, key: Date.now() })
        latest.current.scan()
      }),
    [qt],
  )

  return {
    issues,
    frames,
    vitals,
    routes,
    capabilities,
    currentRoute,
    fixChecks,
    agentCall,
    timeline,
    visitStart,
    isScanning,
    toast,
  }
}
