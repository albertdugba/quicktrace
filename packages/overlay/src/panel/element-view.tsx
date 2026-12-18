/** @jsxImportSource preact */
import { ElementHeader } from './element/element-header'
import { ElementHero } from './element/element-hero'
import { ElementInteractions } from './element/element-interactions'
import { ElementIssues, ElementLayout } from './element/element-layout'
import { ElementRenders } from './element/element-renders'
import { useElementReport } from './element/use-element-report'
import type { PanelProps } from './types'

type ElementViewProps = PanelProps & { element: Element; back: boolean }

/** The element picked in inspect mode, measured live while it's selected. */
export function ElementView(props: ElementViewProps) {
  const report = useElementReport(props.element, props.watchElement)
  return (
    <div class="qt-inspector qt-element">
      <ElementHeader element={props.element} report={report} back={props.back} onStop={props.onFocusClear} />
      <div class="qt-scroll">
        <ElementHero element={props.element} report={report} onPick={props.onFocusElement} />
        <ElementInteractions interactions={report.interactions} />
        <ElementRenders renders={report.renders} />
        <ElementLayout report={report} />
        <ElementIssues issues={report.issues} onSelect={props.onSelect} />
      </div>
    </div>
  )
}
