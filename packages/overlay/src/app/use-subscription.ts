import { useEffect, useState } from 'preact/hooks'

/** A value read from a source, re-read every time the source says it changed. */
export function useSubscription<Value>(
  read: () => Value,
  subscribe: (onChange: () => void) => () => unknown,
  deps: unknown[],
): Value {
  const [value, setValue] = useState(read)

  useEffect(() => {
    const unsubscribe = subscribe(() => setValue(read))
    return () => void unsubscribe()
  }, deps)

  return value
}
