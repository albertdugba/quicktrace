/** @jsxImportSource preact */
import type { Quicktrace } from '@quicktrace/core'
import type { HighlightLayer } from './highlights'
import { Icon } from './icons'
import { InspectCard } from './inspector/inspect-card'
import { useInspectMode } from './inspector/use-inspect-mode'

interface InspectorProps {
  qt: Quicktrace
  layer: HighlightLayer
  onPick: (element: Element) => void
  onExit: () => void
}

export function Inspector(props: InspectorProps) {
  const hover = useInspectMode(props)

  return (
    <>
      <div class="qt-inspect-banner surface">
        <span class="live" />
        Inspecting. Hover any element
        <span class="qt-vsep" />
        <kbd>Esc</kbd>
        <button type="button" class="btn-icon" onClick={props.onExit} aria-label="Exit inspect mode">
          <Icon.close />
        </button>
      </div>
      {hover && <InspectCard hover={hover} />}
    </>
  )
}
