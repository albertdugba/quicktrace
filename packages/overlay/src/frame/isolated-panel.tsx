/** @jsxImportSource preact */
import type { ComponentType } from 'preact'
import type { PanelProps } from '../panel/types'
import { applyPanelAction, panelStateOf } from './page-state'
import { usePanelBridge } from './use-panel-bridge'

interface IsolatedPanelProps {
  url: string
  panel: PanelProps
  /** Shown in the page instead when the frame never loads. */
  Fallback: ComponentType<PanelProps>
}

/** The panel in a cross-site frame, so it stays responsive while the page's main thread is busy. */
export function IsolatedPanel({ url, panel, Fallback }: IsolatedPanelProps) {
  const { frame, status } = usePanelBridge(url, panelStateOf(panel), (action) => applyPanelAction(action, panel))

  if (status === 'failed') return <Fallback {...panel} />

  const style = panel.panelStyle === 'visit' ? ' qt-visit' : ''

  return (
    <section class={`qt-panel surface qt-panel-isolated${style}${panel.closing ? ' closing' : ''}`}>
      <iframe ref={frame} class="qt-panel-iframe" src={url} title="Quicktrace" allow="clipboard-write" />
    </section>
  )
}
