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

export type Scope = string

export interface PanelProps {
  issues: Issue[]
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
  fixChecks: FixCheck[]
  lastVisit?: LastVisit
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
  elementsFor: (id: string) => Element[]
  timeline: TimelineSnapshot
  visitStart: number
  panelStyle: PanelStyle
  onPanelStyle: (style: PanelStyle) => void
  theme: Theme
  onTheme: (theme: Theme) => void
}

export function resolveScope(scope: Scope, current: string): string {
  return scope === 'current' ? current : scope
}
