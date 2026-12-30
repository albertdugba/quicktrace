/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import type { Ref } from 'preact'
import { Icon } from '../icons'
import { type Light, Mascot, type Mood } from '../mascot'
import { DockCounts } from './dock-counts'
import { DOCK_SIZE, dockStyle } from './layout'
import type { Point, Sides } from './types'
import type { RouteToast } from './use-feed'

interface Props {
  sides: Sides
  drag: Point | null
  dockRef: Ref<HTMLButtonElement>
  dragHandlers: Record<'onPointerDown' | 'onPointerMove' | 'onPointerUp', (event: PointerEvent) => void>
  issues: Issue[]
  routeLabel: string
  toast: RouteToast | null
  mood: Mood
  light: Light
  isOpen: boolean
  isClosing: boolean
  isInspecting: boolean
  onToggle: () => void
  onInspect: () => void
  onWake: () => void
}

/** The docked Tracer and, beside it, the readout for the page you're on. */
export function Dock(props: Props) {
  const { sides, drag, isOpen, issues } = props
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    props.onToggle()
  }

  return (
    <div
      class={`qt-dock ${sides.horizontal} ${sides.vertical}${drag ? ' dragging' : ''}`}
      style={dockStyle(sides, drag)}
      onPointerEnter={props.onWake}
      onFocusCapture={props.onWake}
    >
      <button
        type="button"
        ref={props.dockRef}
        class={`qt-mascot-btn${isOpen ? ' away' : ''}`}
        aria-label={`Quicktrace: ${issues.length} issue${issues.length === 1 ? '' : 's'} on this page`}
        aria-expanded={isOpen}
        onKeyDown={onKeyDown}
        {...props.dragHandlers}
      >
        <Mascot mood={props.mood} light={props.light} size={DOCK_SIZE} />
      </button>

      {!drag && <Readout {...props} />}
    </div>
  )
}

function Readout({ issues, routeLabel, toast, isOpen, isClosing, isInspecting, onToggle, onInspect }: Props) {
  return (
    <div class={`qt-bubble${isOpen && !isClosing ? ' away' : ''}`}>
      {toast && (
        <span class="qt-toast surface" key={toast.key}>
          Watching <b class="mono">{toast.route}</b>
        </span>
      )}
      <button type="button" class="qt-summary" onClick={onToggle} data-tip="Open  ⌥⇧Q">
        <DockCounts issues={issues} />
        <span class="route mono">{routeLabel}</span>
      </button>
      <span class="qt-vsep" />
      <button
        type="button"
        class="btn-icon"
        aria-pressed={isInspecting}
        aria-label="Inspect element"
        data-tip="Inspect  ⌥⇧C"
        onClick={onInspect}
      >
        <Icon.crosshair />
      </button>
    </div>
  )
}
