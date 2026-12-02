/** @jsxImportSource preact */
import type { ElementReport } from '@quicktrace/core'
import { openInEditor } from '../../actions'
import { Icon } from '../../icons'
import { CopyPromptButton } from '../copy-prompt-button'
import { formatElementForAI } from '../element-prompt'

interface Props {
  el: Element
  report: ElementReport
  back: boolean
  onStop: () => void
}

export function ElementHeader({ el, report, back, onStop }: Props) {
  const source = report.source
  return (
    <header class="qt-ihead">
      {back && (
        <button type="button" class="tb-btn" onClick={onStop} aria-label="Back to the list">
          <Icon.back />
        </button>
      )}
      <span class="ikind" style={{ '--k': 'var(--accent)' }}>
        <Icon.select />
        Element
      </span>
      <span class="spacer" />
      <button
        type="button"
        class="tb-btn"
        data-tip="Show on page"
        aria-label="Show on page"
        onClick={() => el.scrollIntoView({ block: 'center', behavior: 'smooth' })}
      >
        <Icon.eye />
      </button>
      {source && (
        <button
          type="button"
          class="tb-btn"
          data-tip="Open in editor"
          aria-label="Open in editor"
          onClick={() => openInEditor(source)}
        >
          <Icon.code />
        </button>
      )}
      <button
        type="button"
        class="tb-btn"
        data-tip="Stop measuring"
        aria-label="Stop measuring this element"
        onClick={onStop}
      >
        <Icon.close />
      </button>
      <CopyPromptButton prompt={() => formatElementForAI(report)} hint="Copy what was measured, for Claude or Codex" />
    </header>
  )
}
