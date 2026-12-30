/** @jsxImportSource preact */
import { describeFixCheck, type FixCheck } from '@quicktrace/core'
import { Icon } from '../icons'
import { ToolButton } from './tool-button'

const STATUS_LABEL: Record<FixCheck['status'], string> = {
  waiting: 'Checking',
  fixed: 'Fixed',
  'still-slow': 'Still slow',
  unverified: 'Not verified',
}

interface FixChecksProps {
  checks: FixCheck[]
  onSelect: (id: string) => void
  onDismiss: (id: string) => void
}

/** Fix checks above the panes: what each is waiting for, or its before → after. */
export function FixChecks(props: FixChecksProps) {
  if (!props.checks.length) return null
  const newestFirst = [...props.checks].sort((left, right) => right.startedAt - left.startedAt)
  return (
    <ul class="qt-checks" aria-label="Fix checks">
      {newestFirst.map((check) => (
        <li key={check.id} class={`qt-check ${check.status}`}>
          <span class="status">
            <span class="dot" aria-hidden="true" />
            {STATUS_LABEL[check.status]}
          </span>
          <button type="button" class="title" onClick={() => props.onSelect(check.id)}>
            {check.title}
          </button>
          <span class="detail" aria-live="polite">
            {describeFixCheck(check)}
          </span>
          <ToolButton label={`Dismiss the check for ${check.title}`} onClick={() => props.onDismiss(check.id)}>
            <Icon.close />
          </ToolButton>
        </li>
      ))}
    </ul>
  )
}
