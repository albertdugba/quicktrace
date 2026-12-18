/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'

/** The readout pill's counts: poor and needs-improvement on this page, or "Clear". */
export function DockCounts({ issues }: { issues: Issue[] }) {
  if (issues.length === 0) {
    return (
      <span class="qt-count">
        <span class="dot good" />
        Clear
      </span>
    )
  }

  const poor = issues.filter((issue) => issue.severity === 'poor').length
  const warn = issues.length - poor

  return (
    <>
      {poor > 0 && <Count severity="poor" value={poor} />}
      {warn > 0 && <Count severity="needs-improvement" value={warn} />}
    </>
  )
}

interface CountProps {
  severity: string
  value: number
}

function Count({ severity, value }: CountProps) {
  return (
    <span class="qt-count num">
      <span class={`dot ${severity}`} />
      {value}
    </span>
  )
}
