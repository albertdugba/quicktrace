import type { Issue } from '@quicktrace/core'
import { useEffect, useRef, useState } from 'preact/hooks'
import { type Arrival, diffArrivals, type Seen } from './arrivals'

// Long enough to catch the eye, short enough that the list settles before the next interaction.
const SHOW_MS = 1800

/** Issues that just arrived or changed, each for a moment, so the list can show what moved. */
export function useArrivals(issues: Issue[]): ReadonlyMap<string, Arrival> {
  const seen = useRef<Map<string, Seen> | null>(null)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const [arrivals, setArrivals] = useState<ReadonlyMap<string, Arrival>>(new Map())

  useEffect(() => {
    const isFirstDraw = seen.current === null
    const { seen: next, changes } = diffArrivals(seen.current ?? new Map(), issues, Date.now())

    seen.current = next
    if (isFirstDraw || changes.size === 0) return

    setArrivals((current) => new Map([...current, ...changes]))

    // Each batch fades on its own clock: a burst of changes must not keep earlier rows lit.
    const timer = setTimeout(() => {
      timers.current.delete(timer)
      setArrivals((current) => withoutChanges(current, changes))
    }, SHOW_MS)
    timers.current.add(timer)
  }, [issues])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  return arrivals
}

/** Drops the batch's marks, unless a later change has replaced one. */
function withoutChanges(current: ReadonlyMap<string, Arrival>, changes: ReadonlyMap<string, Arrival>) {
  const next = new Map(current)
  for (const [id, arrival] of changes) if (next.get(id) === arrival) next.delete(id)
  return next
}
