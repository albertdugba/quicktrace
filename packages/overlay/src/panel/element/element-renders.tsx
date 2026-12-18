/** @jsxImportSource preact */
import { type ElementReport, formatValue } from '@quicktrace/core'
import { NodeRow, Section } from '../parts'

export function ElementRenders({ renders }: { renders: ElementReport['renders'] }) {
  return (
    <Section title="Renders inside it">
      <RendersBody renders={renders} />
    </Section>
  )
}

function RendersBody({ renders }: { renders: ElementReport['renders'] }) {
  if (!renders.supported) return <p class="qt-hint">Render data needs a framework adapter, like the React one.</p>
  if (!renders.count) return <p class="qt-hint">Nothing inside it has re-rendered since you selected it.</p>

  const slowest = Math.max(0.1, ...renders.components.map((component) => component.selfMs))

  return (
    <>
      <div class="qt-stat">
        <span class="big num">{renders.count.toLocaleString()}</span>
        <span class="label">
          component renders in {renders.commits} update{renders.commits === 1 ? '' : 's'} ·{' '}
          {formatValue(renders.ms, 'ms')} of render time
        </span>
      </div>
      {renders.components.map((component) => (
        <NodeRow
          key={component.component}
          name={`<${component.component}>`}
          count={component.count}
          tag={component.isTrigger ? 'cause' : undefined}
          note={component.reasons.join(', ')}
          location={component.source}
          value={`${component.selfMs}ms`}
          share={component.selfMs / slowest}
        />
      ))}
    </>
  )
}
