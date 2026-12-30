import type { ComponentInfo } from './registry'

export interface Aggregate {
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
  cause?: string
  causeKind?: CauseKind
  priority?: string
  cascading?: boolean
}

export interface Watch {
  element: Element
  byName: Map<string, Aggregate>
  commits: number
}
