/** @jsxImportSource preact */
import { EXPLAIN, formatIssueForAI, type Issue, primaryLocation } from '@quicktrace/core'
import { openInEditor } from '../../actions'
import { Icon, IssueIcon } from '../../icons'
import { KIND_COLOR } from '../../theme'
import { CopyPromptButton } from '../copy-prompt-button'
import type { PanelProps } from '../types'

export function IssueHeader(props: PanelProps & { issue: Issue; back: boolean }) {
  const { issue } = props
  const location = primaryLocation(issue)

  return (
    <header class="qt-ihead">
      {props.back && (
        <button type="button" class="tb-btn" onClick={() => props.onSelect(null)} aria-label="Back to the list">
          <Icon.back />
        </button>
      )}
      <span class="ikind" style={{ '--k': KIND_COLOR[issue.kind] }}>
        <IssueIcon issue={issue} />
        {EXPLAIN[issue.kind].label}
      </span>
      <span class="spacer" />
      <button
        type="button"
        class="tb-btn"
        data-tip="Show on page"
        aria-label="Show on page"
        onClick={() => props.onReveal(issue)}
      >
        <Icon.eye />
      </button>
      {location && (
        <button
          type="button"
          class="tb-btn"
          data-tip="Open in editor"
          aria-label="Open in editor"
          onClick={() => openInEditor(location)}
        >
          <Icon.code />
        </button>
      )}
      <button
        type="button"
        class="tb-btn"
        data-tip="Ignore"
        aria-label="Ignore this issue"
        onClick={() => props.onIgnore(issue)}
      >
        <Icon.eyeOff />
      </button>
      <CopyPromptButton
        prompt={() => formatIssueForAI(issue, props.capabilities)}
        hint="Copy a prompt for Claude or Codex"
      />
    </header>
  )
}
