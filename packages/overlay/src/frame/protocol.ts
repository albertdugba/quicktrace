import type {
  AgentCall,
  Capabilities,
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

const CHANNEL = 'quicktrace:panel'

/** What the page measured and the framed panel shows. Plain data, so it survives postMessage. */
export interface PanelState {
  issues: Issue[]
  frames: ThreadFrame[]
  routes: RouteStats[]
  currentRoute: string
  vitals: VitalsSnapshot
  capabilities: Capabilities
  fixChecks: FixCheck[]
  agentCall?: AgentCall
  lastVisit?: LastVisit
  timeline: TimelineSnapshot
  visitStart: number
  closing: boolean
  corner: Corner
  live: boolean
  inspecting: boolean
  panelStyle: PanelStyle
  theme: Theme
}

/** What the framed panel asks the page to do. Issues travel by id: the page owns the store. */
export type PanelAction =
  | { type: 'select'; id: string | null }
  | { type: 'hover'; id: string | null }
  | { type: 'reveal'; id: string }
  | { type: 'ignore'; id: string }
  | { type: 'check-fix'; id: string }
  | { type: 'dismiss-check'; id: string }
  | { type: 'clear' }
  | { type: 'close' }
  | { type: 'inspect' }
  | { type: 'corner'; corner: Corner }
  | { type: 'live'; live: boolean }
  | { type: 'panel-style'; style: PanelStyle }
  | { type: 'theme'; theme: Theme }

export type FrameMessage = { channel: typeof CHANNEL } & ({ kind: 'ready' } | { kind: 'action'; action: PanelAction })

export interface PageMessage {
  channel: typeof CHANNEL
  kind: 'state'
  state: PanelState
}

export const frameMessage = (message: { kind: 'ready' } | { kind: 'action'; action: PanelAction }): FrameMessage => ({
  channel: CHANNEL,
  ...message,
})

export const pageMessage = (state: PanelState): PageMessage => ({ channel: CHANNEL, kind: 'state', state })

/** Whether a postMessage payload is one of ours, not some other script's. */
export const isPanelMessage = (data: unknown): data is FrameMessage | PageMessage =>
  typeof data === 'object' && data !== null && (data as { channel?: unknown }).channel === CHANNEL
