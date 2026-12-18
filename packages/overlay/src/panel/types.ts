import type {
  AgentCall,
  Capabilities,
  ElementWatch,
  FixCheck,
  Issue,
  RouteStats,
  ThreadFrame,
  TimelineSnapshot,
  VitalsSnapshot,
} from '@quicktrace/core'
import type { PanelStyle } from '../app/persist'
import type { Corner } from '../app/types'
import type { Theme } from '../theme'
import type { LastVisit } from '../visit/last-visit'

/** 'current' follows the page you're on; 'all' shows every page; otherwise a route. */
export type Scope = string

export interface PanelProps {
  issues: Issue[]
  /** Recent long frames on the main thread. */
  frames: ThreadFrame[]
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
  /** Checks of whether an edit fixed an issue, newest first. */
  fixChecks: FixCheck[]
  /** Each page's vitals from the previous page load, to show what changed. */
  lastVisit?: LastVisit
  /** The coding agent's latest tool call in this page, if one has called. */
  agentCall?: AgentCall
  onCheckFix: (issue: Issue) => void
  onDismissCheck: (id: string) => void
  onClear: () => void
  onClose: () => void
  onCorner: (corner: Corner) => void
  onLive: (live: boolean) => void
  inspecting: boolean
  onInspect: () => void
  focusedElement: Element | null
  onFocusClear: () => void
  onFocusElement: (element: Element) => void
  watchElement: (element: Element) => ElementWatch
  /** The page elements an issue was seen on, still in the document. */
  elementsFor: (id: string) => Element[]
  /** What happened on the page: loading, interactions, shifts. */
  timeline: TimelineSnapshot
  /** When the current route's visit began, on the performance timeline. */
  visitStart: number
  panelStyle: PanelStyle
  onPanelStyle: (style: PanelStyle) => void
  theme: Theme
  onTheme: (theme: Theme) => void
}

export function resolveScope(scope: Scope, current: string): string {
  return scope === 'current' ? current : scope
}
