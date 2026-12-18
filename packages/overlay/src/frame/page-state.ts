import type { Issue } from '@quicktrace/core'
import type { PanelProps } from '../panel/types'
import type { PanelAction, PanelState } from './protocol'

/** The plain-data part of the panel's props, for the framed panel. */
export function panelStateOf(props: PanelProps): PanelState {
  return {
    issues: props.issues,
    frames: props.frames,
    routes: props.routes,
    currentRoute: props.currentRoute,
    vitals: props.vitals,
    capabilities: props.capabilities,
    fixChecks: props.fixChecks,
    agentCall: props.agentCall,
    lastVisit: props.lastVisit,
    timeline: props.timeline,
    visitStart: props.visitStart,
    closing: props.closing,
    corner: props.corner,
    live: props.live,
    inspecting: props.inspecting,
    panelStyle: props.panelStyle,
    theme: props.theme,
  }
}

/** Runs what the framed panel asked for through the same handlers the in-page panel calls. */
export function applyPanelAction(action: PanelAction, props: PanelProps): void {
  const issueById = (id: string): Issue | undefined => props.issues.find((issue) => issue.id === id)
  const withIssue = (id: string, run: (issue: Issue) => void) => {
    const issue = issueById(id)
    if (issue) run(issue)
  }

  switch (action.type) {
    case 'select':
      props.onSelect(action.id ? (issueById(action.id) ?? null) : null)
      break
    case 'hover':
      props.onHover(action.id ? (issueById(action.id) ?? null) : null)
      break
    case 'reveal':
      withIssue(action.id, props.onReveal)
      break
    case 'ignore':
      withIssue(action.id, props.onIgnore)
      break
    case 'check-fix':
      withIssue(action.id, props.onCheckFix)
      break
    case 'dismiss-check':
      props.onDismissCheck(action.id)
      break
    case 'clear':
      props.onClear()
      break
    case 'close':
      props.onClose()
      break
    case 'inspect':
      props.onInspect()
      break
    case 'corner':
      props.onCorner(action.corner)
      break
    case 'live':
      props.onLive(action.live)
      break
    case 'panel-style':
      props.onPanelStyle(action.style)
      break
    case 'theme':
      props.onTheme(action.theme)
      break
  }
}
