/** @jsxImportSource preact */
import type { ElementReport } from '@quicktrace/core'
import { openInEditor } from '../../actions'
import { Icon } from '../../icons'
import { CopyPromptButton } from '../copy-prompt-button'
import { formatElementForAI } from '../element-prompt'
import { BackButton, ToolButton } from '../tool-button'

interface ElementHeaderProps {
  element: Element
  report: ElementReport
  back: boolean
  onStop: () => void
}

/** The measured element's header: show it, open its source, stop measuring, copy a prompt. */
export function ElementHeader({ element, report, back, onStop }: ElementHeaderProps) {
  const source = report.source
  const reveal = () => element.scrollIntoView({ block: 'center', behavior: 'smooth' })

  return (
    <header class="qt-ihead">
      {back && <BackButton onBack={onStop} />}
      <span class="ikind" style={{ '--k': 'var(--accent)' }}>
        <Icon.select />
        Element
      </span>
      <span class="spacer" />

      <ToolButton label="Show on page" tip="Show on page" onClick={reveal}>
        <Icon.eye />
      </ToolButton>
      {source && (
        <ToolButton label="Open in editor" tip="Open in editor" onClick={() => openInEditor(source)}>
          <Icon.code />
        </ToolButton>
      )}
      <ToolButton label="Stop measuring this element" tip="Stop measuring" onClick={onStop}>
        <Icon.close />
      </ToolButton>

      <CopyPromptButton prompt={() => formatElementForAI(report)} hint="Copy what was measured, for Claude or Codex" />
    </header>
  )
}
