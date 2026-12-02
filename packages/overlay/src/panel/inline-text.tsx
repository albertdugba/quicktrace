/** @jsxImportSource preact */
import { inlineCode } from './text'

/** Text with `code` and **bold** spans, as written by diagnose(), EXPLAIN and buildFixes(). */
export function InlineText({
  text,
  as: Tag = 'span',
  class: className,
}: {
  text: string
  as?: 'span' | 'li'
  class?: string
}) {
  // Safe: inlineCode() escapes all HTML before adding its own tags.
  return <Tag class={className} dangerouslySetInnerHTML={{ __html: inlineCode(text) }} />
}
