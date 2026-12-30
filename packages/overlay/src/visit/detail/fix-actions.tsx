/** @jsxImportSource preact */
import { describeFixCheck, type FixCheck, type primaryLocation } from '@quicktrace/core'
import { shortFile } from '../../actions'
import { Icon } from '../../icons'
import { type IssueAction, withKey } from './issue-keys'

interface Props {
  isCopied: boolean
  location: ReturnType<typeof primaryLocation>
  check: FixCheck | undefined
  onRun: (action: IssueAction) => void
}

export function FixActions({ isCopied, location, check, onRun }: Props) {
  const isWaiting = check?.status === 'waiting'
  return (
    <>
      {check && (
        <p class={`qt-checkline ${check.status}`} aria-live="polite">
          <i aria-hidden="true" />
          {describeFixCheck(check)}
        </p>
      )}
      <footer class="qt-vactions">
        <button
          type="button"
          class="btn primary"
          data-tip={withKey('Copies a prompt with the evidence for Claude, Codex or any coding agent', 'ask')}
          onClick={() => onRun('ask')}
        >
          {isCopied ? <Icon.check /> : <Icon.copy />}
          {isCopied ? 'Copied, paste it' : 'Ask your agent'}
        </button>
        {location && (
          <button
            type="button"
            class="btn secondary"
            data-tip={withKey(`Open ${shortFile(location.file)}:${location.line} in your editor`, 'open')}
            onClick={() => onRun('open')}
          >
            <Icon.code />
            <span class="label">Open code</span>
          </button>
        )}
        <span class="spacer" />
        {!isWaiting && (
          <button
            type="button"
            class="btn secondary"
            data-tip={withKey('Edited it? Measure it again', 'check')}
            onClick={() => onRun('check')}
          >
            {check ? 'Check again' : 'Check my fix'}
          </button>
        )}
      </footer>
    </>
  )
}
