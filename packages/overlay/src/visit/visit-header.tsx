/** @jsxImportSource preact */
import { MoreMenu } from '../panel/more-menu'
import { RoutePicker } from '../panel/route-picker'
import { ClearIssuesButton, CloseButton, InspectButton } from '../panel/tool-button'
import type { PanelProps } from '../panel/types'
import { agentStatus } from './agent-status'
import { progressOf, progressText } from './session-progress'
import { useNow } from './use-now'

/** The page you're looking at, that Quicktrace is watching it, what this session's fixes have won, and the panel's controls. */
export function VisitHeader(props: PanelProps & { route: string }) {
  const count =
    props.route === 'all' ? props.issues.length : props.issues.filter((issue) => issue.page === props.route).length
  const progress = progressText(progressOf(props.fixChecks, props.route))
  const agent = agentStatus(props.agentCall, useNow(15_000))
  return (
    <header class="qt-vhead">
      <InspectButton {...props} text="Inspect" />
      <span class="qt-vhead-sep" aria-hidden="true" />
      <span class="qt-watching">
        <i class="live" aria-hidden="true" />
        Watching
      </span>
      <RoutePicker {...props} route={props.route} />
      <span class="qt-watch-count">{count === 0 ? 'no issues' : `${count} ${count === 1 ? 'issue' : 'issues'}`}</span>
      {progress && (
        <span class="qt-progress" aria-live="polite" data-tip="Fixes checked this session">
          {progress}
        </span>
      )}
      <span class="spacer" />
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
      <ClearIssuesButton {...props} />
      <MoreMenu {...props} />
      <CloseButton onClose={props.onClose} />
    </header>
  )
}
