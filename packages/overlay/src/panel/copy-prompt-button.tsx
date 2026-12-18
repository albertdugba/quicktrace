/** @jsxImportSource preact */
import { Icon } from '../icons'
import { useCopy } from './use-copy'

interface CopyPromptButtonProps {
  prompt: () => string
  hint: string
}

export function CopyPromptButton({ prompt, hint }: CopyPromptButtonProps) {
  const { copied, copy } = useCopy()
  return (
    <button
      type="button"
      class={`tb-copy${copied ? ' done' : ''}`}
      onClick={() => copy(prompt())}
      data-tip={hint}
      aria-label={copied ? 'Copied' : 'Copy prompt'}
    >
      {copied ? <Icon.check /> : <Icon.copy />}
      <span class="label">{copied ? 'Copied' : 'Copy prompt'}</span>
    </button>
  )
}
