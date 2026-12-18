import MagicString from 'magic-string'
import { type Annotated, finish, sourceAttributes } from './attributes'
import { positionsIn } from './html'

// Vue's own elements and framework tags that don't render a DOM element of their own.
const VUE_SKIP = new Set([
  'template',
  'slot',
  'component',
  'transition',
  'transition-group',
  'keep-alive',
  'teleport',
  'suspense',
])

/** `src/pages/order-list.vue` → `OrderList`: one SFC is one component. */
export function vueComponentName(file: string): string {
  const base = file
    .split('/')
    .pop()!
    .replace(/\.vue$/, '')
  return base.replace(/(^|[-_])(\w)/g, (_match: string, _separator: string, letter: string) => letter.toUpperCase())
}

/**
 * Adds `data-qt-src` and `data-qt-comp` to every plain HTML element in a Vue
 * SFC's `<template>`, before Vue compiles it. Child components (`<OrderRow>`,
 * `<router-link>`) are left alone, like in JSX, because they may not pass
 * unknown attributes through to the DOM.
 */
export function annotateVue(
  code: string,
  file: string,
  /** Absolute module id, used as the source-map source so paths resolve once, not relative to the file again. */
  sourceId = file,
): Annotated | null {
  const range = templateRange(code)
  if (!range) return null

  const component = vueComponentName(file)
  const position = positionsIn(code)
  const edits = new MagicString(code)
  const template = code.slice(range.start, range.end)
  const isInComment = commentTest(template)
  let count = 0

  for (const match of template.matchAll(/<([a-z][a-z0-9]*(?:-[a-z0-9]+)*)(?=[\s/>])/g)) {
    const tag = match[1]!
    if (tag.includes('-') || VUE_SKIP.has(tag) || isInComment(match.index!)) continue
    const offset = range.start + match.index!
    const { line, column } = position(offset)
    edits.appendLeft(offset + 1 + tag.length, sourceAttributes({ file, line, column, component }))
    count++
  }

  return count > 0 ? finish(edits, sourceId) : null
}

interface TextRange {
  start: number
  end: number
}

/** The root template's contents; undefined when there is none or it isn't HTML (Pug and friends). */
function templateRange(code: string): TextRange | undefined {
  const open = /^<template(\s[^>]*)?>/m.exec(code)
  if (!open || /\slang=["'](?!html)/.test(open[1] ?? '')) return undefined

  const start = open.index + open[0].length
  const end = code.lastIndexOf('</template>')

  return end > start ? { start, end } : undefined
}

/** Whether an offset in `template` falls inside an HTML comment, which can contain anything that looks like a tag. */
function commentTest(template: string): (offset: number) => boolean {
  const comments = [...template.matchAll(/<!--[\s\S]*?-->/g)].map((match) => [
    match.index!,
    match.index! + match[0].length,
  ])
  return (offset) => comments.some(([from, to]) => offset >= from! && offset < to!)
}
