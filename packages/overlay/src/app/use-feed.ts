import type { Issue, Quicktrace, RouteStats, VitalsSnapshot } from '@quicktrace/core'
import { useEffect, useRef, useState } from 'preact/hooks'
import type { HighlightLayer } from '../highlights'
import { usePulse, useTransient } from './use-pulse'

const SCAN_MS = 1400
const TOAST_MS = 2800

export interface RouteToast {
  route: string
  key: number
}

interface Options {
  isLive: boolean
  onActivity: () => void
}

/** Everything Quicktrace reports, as state, plus the short-lived signals the dock shows when it changes. */
export function useFeed(qt: Quicktrace, layer: HighlightLayer, { isLive, onActivity }: Options) {
  const [issues, setIssues] = useState<Issue[]>(() => qt.store.list())
  const [vitals, setVitals] = useState<VitalsSnapshot>(() => qt.vitals())
  const [routes, setRoutes] = useState<RouteStats[]>(() => qt.routes.list())
  const [capabilities, setCapabilities] = useState(() => qt.capabilities())
  const [currentRoute, setCurrentRoute] = useState(() => qt.routes.current())
  const [isScanning, scan] = usePulse(SCAN_MS)
  const [toast, setToast] = useTransient<RouteToast>(TOAST_MS)

  // Read through refs so the subscriptions don't restart when these change.
  const latest = useRef({ isLive, onActivity, scan, setToast })
  latest.current = { isLive, onActivity, scan, setToast }

  useEffect(() => qt.onCapabilities(setCapabilities), [qt])
  useEffect(() => qt.onVitals(setVitals), [qt])

  useEffect(
    () =>
      qt.store.subscribe((event) => {
        setIssues(qt.store.list())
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
        setRoutes(qt.routes.list())
        setCurrentRoute(route)
        latest.current.onActivity()
        if (!previous || route === previous) return
        latest.current.setToast({ route, key: Date.now() })
        latest.current.scan()
      }),
    [qt],
  )

  return { issues, vitals, routes, capabilities, currentRoute, isScanning, toast }
}
