/** A value that tells its listeners when it changes. */
export interface ObservableValue<Value> {
  get: () => Value
  set: (next: Value) => void
  subscribe: (listener: (value: Value) => void) => () => void
}

/** Holds a value and notifies subscribers on every set. */
export function observableValue<Value>(initial: Value): ObservableValue<Value> {
  let current = initial
  const listeners = new Set<(value: Value) => void>()

  return {
    get: () => current,
    set(next) {
      current = next
      for (const listener of listeners) listener(current)
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
