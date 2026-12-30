/** @jsxImportSource preact */
import { type Fix, formatValue, type Issue } from '@quicktrace/core'
import { IssueIcon } from '../../icons'
import { shortTitle } from '../../panel/issue-names'
import { KIND_COLOR } from '../../theme'

interface Props {
  issue: Issue
  fix: Fix | undefined
  onSelect: (issue: Issue) => void
}

export function AlsoClears({ issue, fix, onSelect }: Props) {
  const others = fix?.issues.filter((member) => member.id !== issue.id) ?? []
  if (others.length === 0) return null
  return (
    <section class="qt-section qt-also">
      <h4>The same change clears</h4>
      {others.map((other) => (
        <button key={other.id} type="button" onClick={() => onSelect(other)}>
          <span class="tile" style={{ '--k': KIND_COLOR[other.kind] }}>
            <IssueIcon issue={other} />
          </span>
          <span class="t">{shortTitle(other)}</span>
          <span class={`v ${other.severity}`}>{formatValue(other.value, other.unit)}</span>
        </button>
      ))}
    </section>
  )
}
