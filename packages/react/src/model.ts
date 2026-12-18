import type { ComponentInfo } from './registry'

/** One component's renders within a commit (or a watch window), all instances together. */
export interface Aggregate {
  /** Defined in app code (as opposed to a library like a router or icon set). */
  app: boolean
  definition?: ComponentInfo
  component: string
  count: number
  selfMs: number
  reasons: Set<string>
  isTrigger: boolean
  compiled: boolean
  host?: WeakRef<Element>
}

export type CauseKind = 'state' | 'mount' | 'initial'

export interface Cause {
  name: string
  kind: CauseKind
}

export interface Commit {
  at: number
  aggregates: Aggregate[]
  /** App component whose state change (or mount) caused the costliest renders. */
  cause?: string
  causeKind?: CauseKind
  /** React's scheduler priority for this update (user-blocking, normal, …). */
  priority?: string
  /** Rendered in the same task as the previous commit: a synchronous follow-up update. */
  cascading?: boolean
}

/** An element the inspector asked us to measure: renders of instances inside it. */
export interface Watch {
  element: Element
  byName: Map<string, Aggregate>
  commits: number
}
