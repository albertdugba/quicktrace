import MagicString from 'magic-string'
import { type Annotated, finish, sourceAttributes } from './attributes'
import { positionsIn } from './html'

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

/** Adds `data-qt-src` and `data-qt-comp` to the plain elements of a Vue template. */
export function annotateVue(code: string, file: string, sourceId = file): Annotated | null {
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

function templateRange(code: string): TextRange | undefined {
  const open = /^<template(\s[^>]*)?>/m.exec(code)
  if (!open || /\slang=["'](?!html)/.test(open[1] ?? '')) return undefined

  const start = open.index + open[0].length
  const end = code.lastIndexOf('</template>')

  return end > start ? { start, end } : undefined
}

function commentTest(template: string): (offset: number) => boolean {
  const comments = [...template.matchAll(/<!--[\s\S]*?-->/g)].map((match) => [
    match.index!,
    match.index! + match[0].length,
  ])
  return (offset) => comments.some(([from, to]) => offset >= from! && offset < to!)
}
