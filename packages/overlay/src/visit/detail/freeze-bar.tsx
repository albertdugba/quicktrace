/** @jsxImportSource preact */
import { formatValue, type Issue, type ThreadFrame } from '@quicktrace/core'
import { freezeParts } from '../moments/freeze-parts'

interface Props {
  issue: Issue
  issues: Issue[]
  frame: ThreadFrame
}

export function FreezeBar({ issue, issues, frame }: Props) {
  const parts = freezeParts(issue, issues, frame)
  return (
    <div class="qt-freeze">
      <div class="line" aria-hidden="true">
        {parts.map((part) => (
          <i key={part.label} class={part.isCulprit ? issue.severity : undefined} style={{ flexGrow: part.ms }} />
        ))}
      </div>
      <ul>
        {parts.map((part) => (
          <li key={part.label} class={part.isCulprit ? issue.severity : undefined}>
            <b>{formatValue(part.ms, 'ms')}</b>
            <span>{part.label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
