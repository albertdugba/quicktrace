import { useEffect, useRef } from 'preact/hooks'
import type { FrameStatus } from '../app/use-warm-frame'
import { isPanelMessage, type PanelAction, type PanelState, pageMessage } from './protocol'

// A frame that hasn't drawn by now isn't coming: the dev server may not answer on the other host.
const READY_TIMEOUT_MS = 4000

interface PanelBridgeOptions {
  url: string
  state: PanelState
  isShown: boolean
  onAction: (action: PanelAction) => void
  onStatus: (status: FrameStatus) => void
}

/**
 * Page side of the framed panel: posts the latest state at most once per
 * animation frame while the panel shows, and hands the frame's actions to `onAction`.
 */
export function usePanelBridge(options: PanelBridgeOptions) {
  const frame = useRef<HTMLIFrameElement>(null)
  const latest = useRef(options)
  const hasDrawn = useRef(false)
  const pending = useRef(0)
  const frameOrigin = new URL(options.url).origin

  latest.current = options

  const post = () => {
    pending.current = 0
    frame.current?.contentWindow?.postMessage(pageMessage(latest.current.state), frameOrigin)
  }

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== frameOrigin || event.source !== frame.current?.contentWindow) return
      if (!isPanelMessage(event.data)) return

      if (event.data.kind === 'ready') post()
      if (event.data.kind === 'drawn') {
        hasDrawn.current = true
        latest.current.onStatus('ready')
      }
      if (event.data.kind === 'action') latest.current.onAction(event.data.action)
    }
    const timer = setTimeout(() => {
      if (!hasDrawn.current) latest.current.onStatus('failed')
    }, READY_TIMEOUT_MS)

    addEventListener('message', onMessage)
    return () => {
      clearTimeout(timer)
      removeEventListener('message', onMessage)
      cancelAnimationFrame(pending.current)
    }
  }, [frameOrigin])

  useEffect(() => {
    if (options.isShown && hasDrawn.current && !pending.current) pending.current = requestAnimationFrame(post)
  })

  return frame
}
