/** @jsxImportSource preact */
import { formatValue, type Issue } from '@quicktrace/core'
import { treeName } from '../issue-names'
import { Value } from '../parts'
import { overBudgetLabel } from '../text'

/** Headline, value against its budget, and where it happened. */
export function IssueHero({ issue }: { issue: Issue }) {
  const budget = issue.threshold.needsImprovement
  const scale = Math.max(issue.threshold.poor * 1.4, issue.value * 1.05)
  const at = (value: number) => `${Math.min(100, (value / scale) * 100)}%`
  const name = treeName(issue)

  return (
    <div class="qt-hero">
      <h3>{issue.title}</h3>
      <div class="qt-measure">
        <span class="big">
          <Value issue={issue} />
        </span>
        <span class={`over ${issue.severity}`}>{overBudgetLabel(issue.value, budget)}</span>
        <span class="budget">the {formatValue(budget, issue.unit)} budget</span>
      </div>
      <div class="qt-meter">
        <span class={`fill ${issue.severity}`} style={{ width: at(issue.value) }} />
        <span class="tick" style={{ left: at(budget) }} />
      </div>
      <div class="qt-meta">
        <span class={name.startsWith('<') ? 'comp' : undefined}>{name}</span>
        <span>on {issue.page}</span>
        {issue.count > 1 && <span>seen {issue.count}×</span>}
      </div>
    </div>
  )
}
