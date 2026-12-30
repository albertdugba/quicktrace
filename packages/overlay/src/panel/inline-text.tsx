/** @jsxImportSource preact */
import { inlineCode } from './text'

interface InlineTextProps {
  text: string
  as?: 'span' | 'li' | 'p'
  class?: string
}

export function InlineText({ text, as: Tag = 'span', class: className }: InlineTextProps) {
  // Safe: inlineCode() escapes all HTML before adding its own tags.
  return <Tag class={className} dangerouslySetInnerHTML={{ __html: inlineCode(text) }} />
}
