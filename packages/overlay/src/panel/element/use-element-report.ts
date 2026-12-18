import type { ElementReport, ElementWatch } from '@quicktrace/core'
import { useEffect, useMemo, useState } from 'preact/hooks'

const REFRESH_MS = 400

/** Watches an element while it's selected and returns its live report. */
export function useElementReport(element: Element, watchElement: (element: Element) => ElementWatch): ElementReport {
  const watch = useMemo(() => watchElement(element), [element, watchElement])
  const [report, setReport] = useState<ElementReport>(() => watch.report())

  useEffect(() => {
    setReport(watch.report())
    const timer = setInterval(() => setReport(watch.report()), REFRESH_MS)
    return () => {
      clearInterval(timer)
      watch.stop()
    }
  }, [watch])

  return report
}
