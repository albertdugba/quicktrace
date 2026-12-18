/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { Value } from '../../panel/parts'
import type { PanelProps } from '../../panel/types'
import { interactionDuring, interactionPhrase, momentOf, sinceVisitStart } from '../moment'
import { CostLine } from './cost-line'
import { overrunOf } from './detail-model'

/** When it happened, the issue in a sentence, and its value against the budget, drawn to scale. Each fact once. */
export function DetailHero(props: PanelProps & { issue: Issue }) {
  const { issue } = props
  const { over, rest } = overrunOf(issue)
  const when = whenPhrase(props)

  return (
    <div class="qt-dhero">
      {when && (
        <p class="when">
          <i aria-hidden="true" />
          {when}
          {issue.count > 1 && ` · seen ${issue.count}×`}
        </p>
      )}
      <h3>{issue.title}</h3>
      <div class="measure">
        <span class="big">
          <Value issue={issue} />
        </span>
        <span>
          <b class={`over ${issue.severity}`}>{over}</b> {rest}
        </span>
      </div>
      <CostLine issue={issue} />
    </div>
  )
}

/** "0.1s into the visit", or "Right after you clicked "Add to cart"" when an interaction explains it. */
function whenPhrase(props: PanelProps & { issue: Issue }): string | undefined {
  const interaction = interactionDuring(props.issue.at, props.timeline.interactions)
  const since = sinceVisitStart(momentOf(props.issue, props.timeline), props.visitStart)
  const parts = [since && `${since} into the visit`, interaction && interactionPhrase(interaction)]
  return parts.filter(Boolean).join(' · ') || undefined
}
