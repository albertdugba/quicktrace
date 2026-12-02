/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { Icon } from '../../icons'
import { KeyValues, NodeRow } from '../parts'
import { camel, formatDetail } from '../text'

/** Details already shown elsewhere (the interaction phases, the event name). */
const SHOWN_ELSEWHERE = new Set(['inputDelay', 'processing', 'presentationDelay', 'event', 'invoker'])

/** Everything measured, folded away for digging deeper. */
export function RawData({ issue }: { issue: Issue }) {
  const measurements = Object.entries(issue.details).filter(([key]) => !SHOWN_ELSEWHERE.has(key))
  const stack = issue.stack && issue.stack.length > 1 ? issue.stack.slice(0, 6) : []
  const profile = issue.profile ?? []
  const renders = issue.renders ?? []
  if (measurements.length + stack.length + profile.length + renders.length === 0) return null

  return (
    <details class="qt-raw">
      <summary>
        <Icon.chevronRight />
        Raw data
        <span class="meta">for digging deeper</span>
      </summary>
      {measurements.length > 0 && (
        <RawBlock title="Measurements">
          <KeyValues rows={measurements.map(([key, value]) => [camel(key), formatDetail(key, value)])} />
        </RawBlock>
      )}
      {stack.length > 0 && (
        <RawBlock title="Call stack">
          {stack.map((frame) => (
            <NodeRow
              key={`${frame.functionName}${frame.source?.line}`}
              name={frame.functionName || '(anonymous)'}
              lib={frame.library}
              loc={frame.source}
            />
          ))}
        </RawBlock>
      )}
      {profile.length > 0 && (
        <RawBlock title="Hottest functions">
          {profile.map((frame) => (
            <NodeRow
              key={`${frame.functionName}${frame.source?.line}`}
              name={frame.functionName}
              lib={frame.library}
              loc={frame.source}
              value={`${frame.totalMs}ms`}
              share={frame.totalMs / Math.max(1, profile[0]!.totalMs)}
            />
          ))}
        </RawBlock>
      )}
      {renders.length > 0 && (
        <RawBlock title="Components rendered">
          {renders.map((render) => (
            <NodeRow
              key={render.component}
              name={`<${render.component}>`}
              count={render.count}
              tag={render.isTrigger ? 'cause' : undefined}
              note={render.reasons.join(', ')}
              loc={render.source}
              value={`${render.selfMs}ms`}
              share={render.selfMs / Math.max(0.1, ...renders.map((r) => r.selfMs))}
            />
          ))}
        </RawBlock>
      )}
    </details>
  )
}

function RawBlock({ title, children }: { title: string; children: preact.ComponentChildren }) {
  return (
    <div class="raw-block">
      <h5>{title}</h5>
      {children}
    </div>
  )
}
