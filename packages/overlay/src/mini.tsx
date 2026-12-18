/** @jsxImportSource preact */
import type { Issue, IssueKind } from '@quicktrace/core'
import type { JSX } from 'preact'
import { BlockingMini, HeavyMini, LcpMini, OversizedMini, ShiftMini } from './mini/load-drawings'
import { InteractionMini, LongFrameMini, ReflowMini, RenderMini } from './mini/time-drawings'

const DRAWINGS: Record<IssueKind, (props: { issue: Issue }) => JSX.Element> = {
  'long-frame': LongFrameMini,
  'forced-reflow': ReflowMini,
  'slow-interaction': InteractionMini,
  'slow-render': RenderMini,
  'layout-shift': ShiftMini,
  'oversized-image': OversizedMini,
  'heavy-resource': HeavyMini,
  'slow-lcp': LcpMini,
  'render-blocking': BlockingMini,
}

/**
 * A tiny picture of what happened, for a list row: the "What happened" story
 * in 64×28. Drawn to scale from the issue's own numbers where it has them;
 * the bad part takes the severity colour (CSS: .qt-mini, --bad).
 */
export function Mini({ issue }: { issue: Issue }) {
  const Drawing = DRAWINGS[issue.kind]

  return (
    <svg class={`qt-mini ${issue.severity}`} width="64" height="28" viewBox="0 0 64 28" aria-hidden="true">
      <Drawing issue={issue} />
    </svg>
  )
}
