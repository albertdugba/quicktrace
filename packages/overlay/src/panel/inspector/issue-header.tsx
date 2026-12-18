/** @jsxImportSource preact */
import { EXPLAIN, formatIssueForAI, type Issue, primaryLocation } from '@quicktrace/core'
import { openInEditor } from '../../actions'
import { Icon, IssueIcon } from '../../icons'
import { KIND_COLOR } from '../../theme'
import { type IssueAction, withKey } from '../../visit/detail/issue-keys'
import { CopyPromptButton } from '../copy-prompt-button'
import { BackButton, ToolButton } from '../tool-button'
import type { PanelProps } from '../types'

/**
 * `hasCodeActions` false leaves Open and Check fix to a pane that has its own, larger versions of them; `hasKeys`
 * names each action's shortcut in its tip, where the pane listens for them.
 */
type IssueHeaderProps = PanelProps & {
  issue: Issue
  back: boolean
  hasPrompt?: boolean
  hasCodeActions?: boolean
  hasKeys?: boolean
}

/** The issue's kind and what you can do with it. `hasPrompt` is false where the pane has its own, larger prompt button. */
export function IssueHeader(props: IssueHeaderProps) {
  const { issue } = props
  const location = primaryLocation(issue)
  const isChecking = props.fixChecks.some((check) => check.id === issue.id && check.status === 'waiting')
  const hasCodeActions = props.hasCodeActions !== false
  const tip = (text: string, action: IssueAction) => (props.hasKeys ? withKey(text, action) : text)

  return (
    <header class="qt-ihead">
      {props.back && <BackButton onBack={() => props.onSelect(null)} />}
      <span class="ikind" style={{ '--k': KIND_COLOR[issue.kind] }}>
        <IssueIcon issue={issue} />
        {EXPLAIN[issue.kind].label}
      </span>
      <span class="spacer" />

      <ToolButton
        label="Show on page"
        tip={tip('Show on page', 'show')}
        text="Show"
        onClick={() => props.onReveal(issue)}
      >
        <Icon.eye />
      </ToolButton>
      {hasCodeActions && location && (
        <ToolButton label="Open in editor" tip="Open in editor" text="Open" onClick={() => openInEditor(location)}>
          <Icon.code />
        </ToolButton>
      )}
      {hasCodeActions && (
        <ToolButton
          label="Check whether your edit fixed this issue"
          tip="Check a fix: measure it again after your edit"
          text={isChecking ? 'Checking' : 'Check fix'}
          isPressed={isChecking}
          onClick={() => props.onCheckFix(issue)}
        >
          <Icon.check />
        </ToolButton>
      )}
      <ToolButton
        label="Ignore this issue"
        tip={tip('Ignore: hide it and its repeats', 'ignore')}
        text="Ignore"
        onClick={() => props.onIgnore(issue)}
      >
        <Icon.eyeOff />
      </ToolButton>

      {props.hasPrompt !== false && (
        <CopyPromptButton
          prompt={() => formatIssueForAI(issue, props.capabilities)}
          hint="Copy a prompt for Claude or Codex"
        />
      )}
    </header>
  )
}
