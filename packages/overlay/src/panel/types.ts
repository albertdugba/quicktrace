import type { Capabilities, ElementWatch, Issue, RouteStats, VitalsSnapshot } from '@quicktrace/core'
import type { Corner } from '../app/types'

/** 'current' follows the page you're on; 'all' shows every page; otherwise a route. */
export type Scope = string

export interface PanelProps {
  issues: Issue[]
  routes: RouteStats[]
  currentRoute: string
  scope: Scope
  vitals: VitalsSnapshot
  capabilities: Capabilities
  selected: Issue | null
  closing: boolean
  corner: Corner
  live: boolean
  onScope: (scope: Scope) => void
  onSelect: (issue: Issue | null) => void
  onHover: (issue: Issue | null) => void
  onReveal: (issue: Issue) => void
  onIgnore: (issue: Issue) => void
  onClear: () => void
  onClose: () => void
  onCorner: (corner: Corner) => void
  onLive: (live: boolean) => void
  inspecting: boolean
  onInspect: () => void
  focusEl: Element | null
  onFocusClear: () => void
  onFocusElement: (el: Element) => void
  watchElement: (el: Element) => ElementWatch
}

export function resolveScope(scope: Scope, current: string): string {
  return scope === 'current' ? current : scope
}
