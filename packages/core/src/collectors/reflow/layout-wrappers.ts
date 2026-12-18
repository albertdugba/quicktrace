import type { AnyFunction } from '../../stack'

/** One layout read a wrapper timed: which API, on what, and the wrapper to cut the stack at. */
export interface TimedRead {
  api: string
  target: unknown
  run: () => unknown
  wrapper: AnyFunction
}

type Prototype = Record<string, unknown>

/** Layout-reading properties, by prototype. Built on use: the prototypes only exist in a browser. */
const layoutGetters = (): Array<[object, string[]]> => [
  [HTMLElement.prototype, ['offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft', 'offsetParent', 'innerText']],
  [
    Element.prototype,
    [
      'clientWidth',
      'clientHeight',
      'clientTop',
      'clientLeft',
      'scrollWidth',
      'scrollHeight',
      'scrollTop',
      'scrollLeft',
    ],
  ],
]

const layoutMethods = (): Array<[object, string[]]> => [
  [Element.prototype, ['getBoundingClientRect', 'getClientRects']],
]

function wrapGetter(prototype: object, name: string, time: (read: TimedRead) => unknown): (() => void) | undefined {
  const descriptor = Object.getOwnPropertyDescriptor(prototype, name)
  const get = descriptor?.get
  if (!descriptor || !get) return undefined

  const wrapped = function (this: unknown) {
    return time({ api: name, target: this, run: () => get.call(this), wrapper: wrapped })
  }

  Object.defineProperty(prototype, name, { ...descriptor, get: wrapped })

  return () => Object.defineProperty(prototype, name, descriptor)
}

function wrapMethod(prototype: Prototype, name: string, time: (read: TimedRead) => unknown): (() => void) | undefined {
  const original = prototype[name] as (...args: unknown[]) => unknown
  if (typeof original !== 'function') return undefined

  const wrapped = function (this: unknown, ...args: unknown[]) {
    return time({ api: name, target: this, run: () => original.apply(this, args), wrapper: wrapped })
  }

  prototype[name] = wrapped

  return () => {
    prototype[name] = original
  }
}

/** Wraps every layout-reading API so `time` sees each read. Returns the undo for each wrapper. */
export function wrapLayoutReads(time: (read: TimedRead) => unknown): Array<() => void> {
  const restorers: Array<(() => void) | undefined> = []

  for (const [prototype, names] of layoutGetters()) {
    for (const name of names) restorers.push(wrapGetter(prototype, name, time))
  }

  for (const [prototype, names] of layoutMethods()) {
    for (const name of names) restorers.push(wrapMethod(prototype as Prototype, name, time))
  }

  return restorers.filter((restore) => restore !== undefined)
}
