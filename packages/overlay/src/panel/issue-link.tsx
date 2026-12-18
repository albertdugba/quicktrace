/** @jsxImportSource preact */
import { formatValue, type Issue } from '@quicktrace/core'
import { IssueIcon } from '../icons'
import { KIND_COLOR } from '../theme'

interface IssueLinkProps {
  issue: Issue
  onSelect: (issue: Issue) => void
}

/** A compact, clickable issue row: kind icon, title, value. */
export function IssueLink({ issue, onSelect }: IssueLinkProps) {
  return (
    <button type="button" class="qt-elissue" onClick={() => onSelect(issue)}>
      <span class="kicon" style={{ '--k': KIND_COLOR[issue.kind] }}>
        <IssueIcon issue={issue} />
      </span>
      <span class="t">{issue.title}</span>
      <span class="v num">
        <span class={`dot ${issue.severity}`} />
        {formatValue(issue.value, issue.unit)}
      </span>
    </button>
  )
}
