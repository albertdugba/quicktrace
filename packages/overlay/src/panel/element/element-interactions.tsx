/** @jsxImportSource preact */
import { type ElementReport, formatValue } from '@quicktrace/core'
import { NodeRow, Section } from '../parts'

/** Severity of the worst interaction against the budget (poor past 500ms, as INP). */
export function interactionSeverity(worst: number, budget: number): 'good' | 'needs-improvement' | 'poor' {
  if (worst >= 500) return 'poor'
  if (worst >= budget) return 'needs-improvement'
  return 'good'
}

export function ElementInteractions({ interactions }: { interactions: ElementReport['interactions'] }) {
  const { budget, earlier } = interactions
  return (
    <Section title="Interactions">
      {interactions.count ? (
        <>
          <div class="qt-stat">
            <span class={`big num v-${interactionSeverity(interactions.worst, budget)}`}>
              {formatValue(interactions.worst, 'ms')}
            </span>
            <span class="label">
              worst of {interactions.count} · {interactions.overBudget} over the {budget}ms budget
            </span>
          </div>
          {interactions.latest.map((interaction) => (
            <NodeRow
              key={interaction.at}
              name={interaction.name}
              value={`${Math.round(interaction.duration)}ms`}
              share={Math.min(1, interaction.duration / (budget * 2.5))}
            />
          ))}
        </>
      ) : (
        <p class="qt-hint">Click, type or scroll inside it: each interaction's latency shows up here.</p>
      )}
      {earlier.count > 0 && (
        <p class="qt-hint">
          Before you selected it: {earlier.count} interaction{earlier.count > 1 ? 's' : ''}, worst{' '}
          {formatValue(earlier.worst, 'ms')}.
        </p>
      )}
    </Section>
  )
}
