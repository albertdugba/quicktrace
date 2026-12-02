import { useCallback, useEffect, useRef, useState } from 'preact/hooks'

/** A flag that turns on when pulsed and off `ms` after the last pulse. */
export function usePulse(ms: number): [boolean, () => void] {
  const [isOn, setOn] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const pulse = useCallback(() => {
    setOn(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOn(false), ms)
  }, [ms])

  return [isOn, pulse]
}

/** A value that clears itself `ms` after it was set. */
export function useTransient<T>(ms: number): [T | null, (value: T) => void] {
  const [value, setValue] = useState<T | null>(null)

  useEffect(() => {
    if (value === null) return
    const timer = setTimeout(() => setValue(null), ms)
    return () => clearTimeout(timer)
  }, [value, ms])

  return [value, setValue]
}
