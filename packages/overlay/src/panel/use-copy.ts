import { useState } from 'preact/hooks'
import { copyText } from '../actions'

interface CopyState {
  copied: boolean
  copy: (text: string) => Promise<void>
}

/** Copies text and reports `copied` for a moment, for "Copy prompt" buttons. */
export function useCopy(): CopyState {
  const [copied, setCopied] = useState(false)

  async function copy(text: string) {
    await copyText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return { copied, copy }
}
