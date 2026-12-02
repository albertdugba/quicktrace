/** @jsxImportSource preact */
import { Icon } from '../icons'
import { useCopy } from './use-copy'

export function CopyPromptButton({ prompt, hint }: { prompt: () => string; hint: string }) {
  const { copied, copy } = useCopy()
  return (
    <button type="button" class={`tb-copy${copied ? ' done' : ''}`} onClick={() => copy(prompt())} data-tip={hint}>
      {copied ? <Icon.check /> : <Icon.copy />}
      {copied ? 'Copied' : 'Copy prompt'}
    </button>
  )
}
