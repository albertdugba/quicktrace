import { useEffect, useState } from 'preact/hooks'

/** The current time, refreshed every `everyMs`, for labels like "idle · 5m" that age while nothing else changes. */
export function useNow(everyMs: number): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs)
    return () => clearInterval(timer)
  }, [everyMs])
  return now
}
