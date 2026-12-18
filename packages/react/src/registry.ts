import type { Fiber } from 'bippy'

export interface ComponentInfo {
  name: string
  file: string
  line: number
}

declare global {
  // Filled in by the bundler plugin: every component defined in app code.
  var __QT_COMPONENTS__: WeakMap<object, ComponentInfo> | undefined
}

/** Where an app component is defined; undefined for library components. */
export function appInfo(fiber: Fiber): ComponentInfo | undefined {
  const registry = globalThis.__QT_COMPONENTS__
  if (!registry) return undefined

  const { elementType, type } = fiber as unknown as { elementType: object | null; type: object | null }

  return (elementType && registry.get(elementType)) || (type && registry.get(type)) || undefined
}

/** Without the registry (no bundler plugin) we can't tell, so treat everything as app code. */
export const isApp = (fiber: Fiber) => !globalThis.__QT_COMPONENTS__ || !!appInfo(fiber)
