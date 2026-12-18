/** @jsxImportSource preact */
import type { ElementReport } from '@quicktrace/core'
import { SourceLink } from '../parts'
import { Breadcrumb } from './breadcrumb'

interface Props {
  element: Element
  report: ElementReport
  onPick: (element: Element) => void
}

export function ElementHero({ element, report, onPick }: Props) {
  const name = report.component ? `<${report.component}>` : report.label
  const elapsedSeconds = Math.max(0, Math.round((performance.now() - report.since) / 1000))

  return (
    <div class="qt-hero">
      <h3 class={report.component ? 'comp' : ''}>{name}</h3>
      <div class="qt-meta">
        <span class="mono">{report.selector}</span>
        <span>
          {report.width}×{report.height}
        </span>
        {report.source && <SourceLink location={report.source} />}
      </div>
      <Breadcrumb element={element} onPick={onPick} />
      <div class={`qt-live${report.connected ? '' : ' gone'}`}>
        <i />
        {report.connected
          ? `Measuring live · ${elapsedSeconds}s. Use the element to see its numbers.`
          : 'This element left the page. Showing what was measured.'}
      </div>
    </div>
  )
}
