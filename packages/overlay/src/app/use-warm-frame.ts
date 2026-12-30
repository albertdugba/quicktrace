import { useCallback, useRef, useState } from 'preact/hooks'

export type FrameStatus = 'loading' | 'ready' | 'failed'

export interface WarmFrame {
  isMounted: boolean
  status: FrameStatus
  onStatus: (status: FrameStatus) => void
  warm: () => void
  whenSettled: (run: () => void) => void
}

export function useWarmFrame(url: string | null): WarmFrame {
  const [isMounted, setMounted] = useState(false)
  const [status, setStatus] = useState<FrameStatus>(url ? 'loading' : 'failed')
  const latest = useRef(status)
  const waiting = useRef<(() => void) | null>(null)

  const warm = useCallback(() => setMounted(url !== null), [url])

  const onStatus = useCallback((next: FrameStatus) => {
    latest.current = next
    setStatus(next)
    if (next === 'loading') return

    const run = waiting.current
    waiting.current = null
    run?.()
  }, [])

  const whenSettled = useCallback(
    (run: () => void) => {
      if (latest.current !== 'loading') return run()

      waiting.current = run
      warm()
    },
    [warm],
  )

  return { isMounted, status, onStatus, warm, whenSettled }
}
