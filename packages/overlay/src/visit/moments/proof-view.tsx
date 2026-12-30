/** @jsxImportSource preact */
import { type Fix, type FixCheck, formatValue } from '@quicktrace/core'
import { Icon } from '../../icons'
import { Mascot } from '../../mascot'
import { InlineText } from '../../panel/inline-text'
import { BackButton, ToolButton } from '../../panel/tool-button'
import type { PanelProps } from '../../panel/types'
import type { Moment } from './moments'
import { placeOfCheck } from './place'
import { afterText, proofHeadline } from './proof-text'

type Props = PanelProps & { check: FixCheck; moments: Moment[]; back: boolean }

export function ProofView({ check, moments, ...props }: Props) {
  const place = placeOfCheck(check)
  const next = nextFix(moments, place.key)
  return (
    <div class="qt-inspector qt-proof">
      <div class="qt-ihead">
        {props.back && <BackButton onBack={() => props.onSelect(null)} />}
        <span class="iname">{place.name}</span>
        <span class="spacer" />
        <ToolButton
          label="Dismiss this result"
          tip="Remove it from the list"
          text="Dismiss"
          onClick={() => props.onDismissCheck(check.id)}
        >
          <Icon.close />
        </ToolButton>
      </div>
      <div class="qt-scroll body">
        <Mascot mood="celebrating" light="good" size={72} />
        <h3 aria-live="polite">{proofHeadline(check)}</h3>
        <p>{check.title}</p>
        <BeforeAfter check={check} />
      </div>
      {next && (
        <footer class="qt-vactions">
          <button type="button" class="btn primary next" onClick={() => props.onSelect(next.primary)}>
            <span class="label">
              Next: <InlineText text={next.action} />
            </span>
            <Icon.chevronRight />
          </button>
        </footer>
      )}
    </div>
  )
}

function nextFix(moments: Moment[], placeKey: string): Fix | undefined {
  const same = moments.find((moment) => moment.key === placeKey)?.fixes[0]
  return same ?? moments.find((moment) => moment.fixes.length > 0)?.fixes[0]
}

function BeforeAfter({ check }: { check: FixCheck }) {
  const budget = check.threshold.needsImprovement
  const after = check.after ?? budget
  const scale = Math.max(check.before, after, budget, Number.EPSILON)
  const percent = (value: number) => `${(value / scale) * 100}%`
  return (
    <div class="bars">
      <span class="label">Before</span>
      <span class="line">
        <i class="before" style={{ width: percent(check.before) }} />
      </span>
      <b>{formatValue(check.before, check.unit)}</b>
      <span class="label">Now</span>
      <span class="line">
        <i class="after" style={{ width: percent(after) }} />
      </span>
      <b class="good">{afterText(check)}</b>
      {check.after !== undefined && <span class="budget">Budget {formatValue(budget, check.unit)}</span>}
    </div>
  )
}
