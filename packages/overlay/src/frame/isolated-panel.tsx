/** @jsxImportSource preact */
import type { FrameStatus } from '../app/use-warm-frame'
import type { PanelProps } from '../panel/types'
import { applyPanelAction, panelStateOf } from './page-state'
import { usePanelBridge } from './use-panel-bridge'

interface IsolatedPanelProps {
  url: string
  panel: PanelProps
  isShown: boolean
  onStatus: (status: FrameStatus) => void
}

/** The panel in a cross-site frame, so it stays responsive while the page's main thread is busy. */
export function IsolatedPanel({ url, panel, isShown, onStatus }: IsolatedPanelProps) {
  const frame = usePanelBridge({
    url,
    state: panelStateOf(panel),
    isShown,
    onAction: (action) => applyPanelAction(action, panel),
    onStatus,
  })
  const style = panel.panelStyle === 'visit' ? ' qt-visit' : ''

  return (
    <section
      class={`qt-panel surface qt-panel-isolated${style}${isShown ? '' : ' resting'}${panel.closing ? ' closing' : ''}`}
    >
      <iframe ref={frame} class="qt-panel-iframe" src={url} title="Quicktrace" allow="clipboard-write" />
    </section>
  )
}
