/** @jsxImportSource preact */
import type { Fix, FixCheck } from '@quicktrace/core'
import { IssueIcon } from '../../icons'
import { InlineText } from '../../panel/inline-text'
import type { PanelProps } from '../../panel/types'
import { KIND_COLOR } from '../../theme'
import type { Arrival } from '../arrivals'

type Props = PanelProps & { fix: Fix; shownId: string | undefined; arrivals: ReadonlyMap<string, Arrival> }

export function FixRow({ fix, ...props }: Props) {
  const { primary, issues, payoff } = fix
  const isShown = issues.some((issue) => issue.id === props.shownId)
  const arrival = arrivalOf(fix, props.arrivals)
  const check = props.fixChecks.find((candidate) => issues.some((issue) => issue.id === candidate.id))
  const open = () => props.onSelect(primary)

  return (
    <div
      role="treeitem"
      aria-selected={isShown}
      tabIndex={-1}
      class={`qt-fixrow${isShown ? ' sel' : ''}${arrival ? ` arrive-${arrival}` : ''}`}
      onClick={open}
      onKeyDown={(event) => event.key === 'Enter' && open()}
      onMouseEnter={() => props.onHover(primary)}
    >
      <span class="tile" style={{ '--k': KIND_COLOR[primary.kind] }}>
        <IssueIcon issue={primary} />
      </span>
      <InlineText class="action" text={fix.action} />
      <span class="payoff">
        {payoff.estimate ? '≈' : ''}
        {payoff.value}
      </span>
      <span class="sub">
        <CheckPill check={check} />
        {fix.where && (
          <span class="mono">
            {fix.where.file.split('/').pop()}:{fix.where.line}
          </span>
        )}
        <span>{issues.length > 1 ? `clears ${issues.length} issues` : fix.why}</span>
      </span>
      <span class="per">{payoff.per}</span>
    </div>
  )
}

function arrivalOf(fix: Fix, arrivals: ReadonlyMap<string, Arrival>): Arrival | undefined {
  const changes = fix.issues.map((issue) => arrivals.get(issue.id))
  return (['new', 'worse', 'again'] as const).find((arrival) => changes.includes(arrival))
}

function CheckPill({ check }: { check: FixCheck | undefined }) {
  if (check?.status === 'waiting')
    return (
      <span class="pill checking">
        <i />
        checking
      </span>
    )
  if (check?.status === 'still-slow')
    return (
      <span class="pill still-slow" data-tip="Your last fix did not bring it under budget">
        still slow
      </span>
    )
  if (check?.status === 'unverified')
    return (
      <span class="pill unverified" data-tip="The page may have broken, so the fix can't be confirmed">
        not verified
      </span>
    )
  return null
}
