import { useMemo, useRef, useState } from 'preact/hooks'
import type { Tip, TipApi } from './tip-types'

const CLOSE_DELAY = 140

type Timer = ReturnType<typeof setTimeout> | undefined

/**
 * The one tooltip on screen, opened and closed after short delays. Once one is
 * showing, opening another switches instantly, so moving along a toolbar feels quick.
 */
export function useTipController(): [Tip | null, TipApi] {
  const [tip, setTip] = useState<Tip | null>(null)
  const openTimer = useRef<Timer>(undefined)
  const closeTimer = useRef<Timer>(undefined)
  const isVisible = useRef(false)

  const api = useMemo<TipApi>(() => {
    const clearTimers = () => {
      clearTimeout(openTimer.current)
      clearTimeout(closeTimer.current)
    }

    const show = (next: Tip) => {
      isVisible.current = true
      setTip(next)
    }

    const hide = () => {
      isVisible.current = false
      setTip(null)
    }

    return {
      open(next, delay) {
        clearTimers()
        if (isVisible.current) show(next)
        else openTimer.current = setTimeout(() => show(next), delay)
      },
      close(isImmediate = false) {
        clearTimers()
        if (isImmediate) hide()
        else closeTimer.current = setTimeout(hide, CLOSE_DELAY)
      },
      hold() {
        clearTimeout(closeTimer.current)
      },
    }
  }, [])

  return [tip, api]
}
