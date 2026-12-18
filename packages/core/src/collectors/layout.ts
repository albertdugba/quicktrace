import type { LayoutShiftEntry } from '../loaf'
import { supports } from '../loaf'
import { recent } from '../recent'
import { routes } from '../routes'
import type { CollectorContext } from './context'
import { navigationIdOf } from './entry'
import { trackInsertions } from './layout-shift/inserted-elements'
import { byArea, movedElements, reportShift } from './layout-shift/report-shift'

/** Individual layout shifts, with every node that moved and where it moved. */
export function collectLayoutShifts(context: CollectorContext): () => void {
  if (!supports('layout-shift')) return () => {}

  const insertions = trackInsertions()

  function onShift(entry: LayoutShiftEntry) {
    if (entry.hadRecentInput) return

    routes().recordShift(entry.startTime, entry.value, navigationIdOf(entry))

    const moved = movedElements(entry)
    if (!moved.length) return

    recent.addShift({
      start: entry.startTime,
      value: entry.value,
      nodes: moved.map((source) => new WeakRef(source.node)),
    })

    const ranked = byArea(moved)
    const biggest = ranked[0]!
    const culprit = insertions.culpritFor(biggest.node, biggest.currentRect, entry.startTime)

    void reportShift(context, entry, ranked, culprit)
  }

  const shiftObserver = new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as LayoutShiftEntry[]) onShift(entry)
  })

  shiftObserver.observe({ type: 'layout-shift', buffered: true })

  return () => {
    shiftObserver.disconnect()
    insertions.disconnect()
  }
}
