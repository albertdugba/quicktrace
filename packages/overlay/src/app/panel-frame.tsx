/** @jsxImportSource preact */
import type { Ref } from 'preact'
import { IsolatedPanel } from '../frame/isolated-panel'
import { type Light, Mascot, type Mood } from '../mascot'
import { Panel } from '../panel/panel'
import type { PanelProps } from '../panel/types'
import { type PanelSize, Resizers } from '../resize'
import { VisitPanel } from '../visit/visit-panel'
import { PERCH_SIZE, panelStyle, sidesOf } from './layout'
import type { WarmFrame } from './use-warm-frame'

export interface PanelFrameProps {
  panel: PanelProps
  size: PanelSize
  onSize: (size: PanelSize, isDone: boolean) => void
  perch: Ref<HTMLButtonElement>
  /** Where the cross-site panel frame lives, or null to render the panel in the page. */
  frameURL: string | null
  frame: WarmFrame
  isOpen: boolean
  mood: Mood
  light: Light
}

/** The panel in its corner: resize handles, the Tracer perched on top, and the panel itself. */
export function PanelFrame(props: PanelFrameProps) {
  const { panel, size, onSize, perch, frameURL, frame, isOpen, mood, light } = props
  const sides = sidesOf(panel.corner)
  const Body = panel.panelStyle === 'classic' ? Panel : VisitPanel
  // An element view watches live page elements, which only the page can do.
  const isFramed = frame.status !== 'failed' && !panel.focusedElement

  return (
    <div
      class={`qt-panel-wrap ${sides.horizontal} ${sides.vertical}${isOpen ? '' : ' unseen'}`}
      style={panelStyle(sides, size)}
    >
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
      {frameURL && frame.isMounted && frame.status !== 'failed' && (
        <IsolatedPanel url={frameURL} panel={panel} isShown={isOpen && isFramed} onStatus={frame.onStatus} />
      )}
      {isOpen && !isFramed && <Body {...panel} />}
    </div>
  )
}
