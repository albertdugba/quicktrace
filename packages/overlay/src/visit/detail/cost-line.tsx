/** @jsxImportSource preact */
import { formatValue, type Issue } from '@quicktrace/core'
import { costScale } from './detail-model'

const percent = (fraction: number) => `${(fraction * 100).toFixed(2)}%`

/** The value against its budget on one line, to scale: neutral up to the budget, severity colour past it. */
export function CostLine({ issue }: { issue: Issue }) {
  const budget = issue.threshold.needsImprovement
  const { budgetAt, valueAt } = costScale(issue.value, budget)
  const isOver = issue.value > budget
  // Labels closer than this on the line would run into each other; the end label wins.
  const isBudgetLabelled = Math.abs(valueAt - budgetAt) > 0.18
  const isZeroLabelled = budgetAt > 0.1

  return (
    <div class={`qt-cost ${issue.severity}`} aria-hidden="true">
      <div class="line">
        <span class="within" style={{ width: percent(Math.min(valueAt, budgetAt)) }} />
        {isOver && <span class="past" style={{ left: percent(budgetAt), width: percent(valueAt - budgetAt) }} />}
        <i class="tick budget" style={{ left: percent(budgetAt) }} />
        <i class="tick value" style={{ left: percent(valueAt) }} />
      </div>
      <div class="labels">
        {isZeroLabelled && <span style={{ left: 0 }}>0</span>}
        {isBudgetLabelled && (
          <span class="budget" style={{ left: percent(budgetAt) }}>
            {formatValue(budget, issue.unit)}
          </span>
        )}
        <span class="value" style={{ left: percent(valueAt) }}>
          {formatValue(issue.value, issue.unit)}
        </span>
      </div>
    </div>
  )
}
