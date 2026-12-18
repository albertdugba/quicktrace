import { useCallback, useEffect, useRef, useState } from 'preact/hooks'

const SLEEP_AFTER_MS = 60_000
const CHECK_EVERY_MS = 5000

/** Dozes off after a quiet minute unless `isBusy()`; `wake` records activity. */
export function useActivity(isBusy: () => boolean) {
  const [isAsleep, setAsleep] = useState(false)
  const lastActivity = useRef(Date.now())
  const busy = useRef(isBusy)

  busy.current = isBusy

  const wake = useCallback(() => {
    lastActivity.current = Date.now()
    setAsleep(false)
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      if (!busy.current() && Date.now() - lastActivity.current > SLEEP_AFTER_MS) setAsleep(true)
    }, CHECK_EVERY_MS)
    return () => clearInterval(timer)
  }, [])

  return { isAsleep, wake }
}
