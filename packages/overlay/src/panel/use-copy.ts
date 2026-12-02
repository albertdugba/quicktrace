import { useState } from 'preact/hooks'
import { copyText } from '../actions'

/** Copies text and reports `copied` for a moment, for "Copy prompt" buttons. */
export function useCopy(): { copied: boolean; copy: (text: string) => Promise<void> } {
  const [copied, setCopied] = useState(false)

  async function copy(text: string) {
    await copyText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return { copied, copy }
}
