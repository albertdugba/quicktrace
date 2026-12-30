/** @jsxImportSource preact */
import { type FixCheck, formatValue } from '@quicktrace/core'
import { Icon, IssueIcon } from '../../icons'
import { KIND_COLOR } from '../../theme'
import { afterText } from './proof-text'

interface Props {
  check: FixCheck
  isShown: boolean
  onProof: (id: string) => void
}

export function ProvedRow({ check, isShown, onProof }: Props) {
  const before = formatValue(check.before, check.unit)
  const isMeasured = check.after !== undefined
  return (
    <div
      role="treeitem"
      aria-selected={isShown}
      tabIndex={-1}
      class={`qt-fixrow proved${isShown ? ' sel' : ''}`}
      onClick={() => onProof(check.id)}
      onKeyDown={(event) => event.key === 'Enter' && onProof(check.id)}
    >
      <span class="tile" style={{ '--k': KIND_COLOR[check.kind] }}>
        <IssueIcon issue={{ kind: check.kind, details: {} }} />
        <span class="tick">
          <Icon.check />
        </span>
      </span>
      <span class="action">{check.title}</span>
      <span class="payoff">{isMeasured ? `${before} → ${afterText(check)}` : afterText(check)}</span>
      <span class="sub">
        <span>{isMeasured ? 'fixed' : `fixed, was ${before}`}</span>
      </span>
      <span class="per">{isMeasured ? 'measured' : 'did not repeat'}</span>
    </div>
  )
}
