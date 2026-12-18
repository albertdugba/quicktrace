import type { RouteStats } from '@quicktrace/core'
import { useEffect, useRef, useState } from 'preact/hooks'
import { type LastVisit, pageVitalsOf } from '../visit/last-visit'

const STORAGE_KEY = 'quicktrace:lastVisit'

/**
 * Each page's vitals from the previous page load. Read once at start, before this load writes anything, and saved
 * when the page goes away; pages not visited this time keep what they had.
 */
export function useLastVisit(routes: RouteStats[]): LastVisit {
  const [previous] = useState(readLastVisit)
  const latest = useRef(routes)
  latest.current = routes

  useEffect(() => {
    // pagehide fires on reloads, navigations and bfcache; unload does not fire reliably on all of them.
    const save = () => writeLastVisit({ ...readLastVisit(), ...pageVitalsOf(latest.current) })
    addEventListener('pagehide', save)
    return () => removeEventListener('pagehide', save)
  }, [])

  return previous
}

// Blocked or corrupt storage is fine: the band just won't compare.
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
