import { useEffect, useRef, useState } from 'preact/hooks'
import { isPanelMessage, type PanelAction, type PanelState, pageMessage } from './protocol'

// A frame that hasn't said hello by now isn't coming: the dev server may not answer on the other host.
const READY_TIMEOUT_MS = 4000

export type BridgeStatus = 'loading' | 'ready' | 'failed'

/**
 * Page side of the framed panel: posts the latest state at most once per
 * animation frame, and hands the frame's actions to `onAction`.
 */
export function usePanelBridge(url: string, state: PanelState, onAction: (action: PanelAction) => void) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [status, setStatus] = useState<BridgeStatus>('loading')
  const latest = useRef({ state, onAction })
  const pending = useRef(0)
  const frameOrigin = new URL(url).origin

  latest.current = { state, onAction }

  const post = () => {
    pending.current = 0
    frame.current?.contentWindow?.postMessage(pageMessage(latest.current.state), frameOrigin)
  }

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== frameOrigin || event.source !== frame.current?.contentWindow) return
      if (!isPanelMessage(event.data) || !('kind' in event.data)) return

      if (event.data.kind === 'ready') {
        setStatus('ready')
        post()
      }
      if (event.data.kind === 'action') latest.current.onAction(event.data.action)
    }
    const timer = setTimeout(
      () => setStatus((current) => (current === 'loading' ? 'failed' : current)),
      READY_TIMEOUT_MS,
    )

    addEventListener('message', onMessage)
    return () => {
      clearTimeout(timer)
      removeEventListener('message', onMessage)
      cancelAnimationFrame(pending.current)
    }
  }, [frameOrigin])

  useEffect(() => {
    if (status === 'ready' && !pending.current) pending.current = requestAnimationFrame(post)
  })

  return { frame, status }
}
