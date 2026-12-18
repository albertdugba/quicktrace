import MagicString from 'magic-string'
import { sourceAttributes } from './attributes'

const SKIP_TAGS = new Set(['script', 'style', 'template', 'noscript', 'html', 'head', 'body'])

/** Annotates the static elements in index.html's body with their line and column. */
export function annotateHTML(html: string, file: string): string {
  const bodyAt = html.search(/<body[\s>]/i)
  if (bodyAt < 0) return html

  const position = positionsIn(html)
  const edits = new MagicString(html)
  // Tags inside comments and raw-text blocks aren't elements: blank them out in a copy we scan.
  const scannable = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, (match) =>
    ' '.repeat(match.length),
  )
  const tags = /<([a-z][a-z0-9-]*)(?=[\s/>])/gi

  tags.lastIndex = bodyAt

  for (let match = tags.exec(scannable); match; match = tags.exec(scannable)) {
    if (SKIP_TAGS.has(match[1]!.toLowerCase())) continue
    const { line, column } = position(match.index)
    edits.appendLeft(match.index + match[0].length, sourceAttributes({ file, line, column }))
  }

  return edits.toString()
}

interface LineColumn {
  line: number
  column: number
}

/** 1-based line and column of an offset in `text`. */
export function positionsIn(text: string): (offset: number) => LineColumn {
  const lineStarts = [0]
  for (let index = 0; index < text.length; index++) if (text.charCodeAt(index) === 10) lineStarts.push(index + 1)

  return (offset) => {
    let index = 0
    while (index + 1 < lineStarts.length && lineStarts[index + 1]! <= offset) index++
    return { line: index + 1, column: offset - lineStarts[index]! + 1 }
  }
}
