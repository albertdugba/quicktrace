/** @jsxImportSource preact */
import { MoreMenu } from '../panel/more-menu'
import { RoutePicker } from '../panel/route-picker'
import { ClearIssuesButton, CloseButton, InspectButton } from '../panel/tool-button'
import type { PanelProps } from '../panel/types'
import { agentStatus } from './agent-status'
import { HeaderVitals } from './header-vitals'
import { progressOf, progressText } from './session-progress'
import { useNow } from './use-now'

/** The page you're looking at and how it feels to use, what this session's fixes have won, and the panel's controls. */
export function VisitHeader(props: PanelProps & { route: string }) {
  const progress = progressText(progressOf(props.fixChecks, props.route))
  const agent = agentStatus(props.agentCall, useNow(15_000))
  return (
    <header class="qt-vhead">
      <RoutePicker {...props} route={props.route} />
      <HeaderVitals
        route={props.route}
        routes={props.routes}
        vitals={props.vitals}
        capabilities={props.capabilities}
        lastVisit={props.lastVisit}
      />
      <span class="spacer" />
      {progress && (
        <span class="qt-progress" aria-live="polite" data-tip="Fixes checked this session">
          {progress}
        </span>
      )}
      {agent && (
        <span
          class={`qt-agent${agent.isActive ? ' active' : ''}`}
          aria-live="polite"
          data-tip={`Your coding agent's latest call over MCP: ${props.agentCall?.tool}`}
        >
          <i aria-hidden="true" />
          {agent.text}
        </span>
      )}
      <InspectButton {...props} text="Inspect" />
      <ClearIssuesButton {...props} />
      <MoreMenu {...props} />
      <CloseButton onClose={props.onClose} />
    </header>
  )
}
