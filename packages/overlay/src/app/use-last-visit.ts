import type { RouteStats } from '@quicktrace/core'
import { useEffect, useRef, useState } from 'preact/hooks'
import { type LastVisit, pageVitalsOf } from '../visit/last-visit'

const STORAGE_KEY = 'quicktrace:lastVisit'

/** Each page's vitals from the previous page load. */
export function useLastVisit(routes: RouteStats[]): LastVisit {
  const [previous] = useState(readLastVisit)
  const latest = useRef(routes)
  latest.current = routes

  useEffect(() => {
    // Unlike unload, pagehide also fires reliably for bfcache.
    const save = () => writeLastVisit({ ...readLastVisit(), ...pageVitalsOf(latest.current) })
    addEventListener('pagehide', save)
    return () => removeEventListener('pagehide', save)
  }, [])

  return previous
}

function readLastVisit(): LastVisit {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as LastVisit
  } catch {
    return {}
  }
}

function writeLastVisit(visit: LastVisit) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(visit))
  } catch {}
}
