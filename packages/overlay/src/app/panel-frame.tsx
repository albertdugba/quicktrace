/** @jsxImportSource preact */
import type { Ref } from 'preact'
import { IsolatedPanel } from '../frame/isolated-panel'
import { type Light, Mascot, type Mood } from '../mascot'
import { Panel } from '../panel/panel'
import type { PanelProps } from '../panel/types'
import { type PanelSize, Resizers } from '../resize'
import { VisitPanel } from '../visit/visit-panel'
import { PERCH_SIZE, panelStyle, sidesOf } from './layout'

export interface PanelFrameProps {
  panel: PanelProps
  size: PanelSize
  onSize: (size: PanelSize, isDone: boolean) => void
  perch: Ref<HTMLButtonElement>
  /** Where the cross-site panel frame lives, or null to render the panel in the page. */
  frameURL: string | null
  mood: Mood
  light: Light
}

/** The open panel in its corner: resize handles, the Tracer perched on top, and the panel itself. */
export function PanelFrame({ panel, size, onSize, perch, frameURL, mood, light }: PanelFrameProps) {
  const sides = sidesOf(panel.corner)
  const Body = panel.panelStyle === 'classic' ? Panel : VisitPanel
  // An element view watches live page elements, which only the page can do.
  const isFramed = !!frameURL && !panel.focusedElement

  return (
    <div class={`qt-panel-wrap ${sides.horizontal} ${sides.vertical}`} style={panelStyle(sides, size)}>
      <Resizers corner={panel.corner} size={size} onSize={onSize} />
      <button
        type="button"
        class="qt-perch"
        ref={perch}
        onClick={panel.onClose}
        title="Close (Esc)"
        aria-label="Close Quicktrace"
      >
        <Mascot mood={mood} light={light} size={PERCH_SIZE} />
      </button>
      {isFramed ? <IsolatedPanel url={frameURL} panel={panel} Fallback={Body} /> : <Body {...panel} />}
    </div>
  )
}
