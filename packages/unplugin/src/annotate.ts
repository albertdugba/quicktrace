import { parse } from '@babel/parser'
import MagicString from 'magic-string'

export const SOURCE_ATTR = 'data-qt-src'
export const COMPONENT_ATTR = 'data-qt-comp'

type Node = { type: string; start?: number | null; end?: number | null; loc?: { start: { line: number; column: number }; end: { line: number; column: number } } | null; [key: string]: unknown }

const isComponentName = (name: unknown): name is string => typeof name === 'string' && /^[A-Z]/.test(name)

/**
 * Adds `data-qt-src="file:line:col"` (and `data-qt-comp="Component"`) to every
 * intrinsic JSX element (`<div>`, `<button>`…). Works for any JSX runtime:
 * React, Preact, Solid. Component elements (`<Card>`) are left alone because
 * they may not forward unknown props to the DOM.
 */
export function annotateJSX(
  code: string,
  file: string,
  /** Absolute module id, used as the source-map source so paths resolve correctly. */
  sourceId = file,
): { code: string; map: ReturnType<MagicString['generateMap']> } | null {
  if (!code.includes('<')) return null
  let ast: Node
  try {
    ast = parse(code, {
      sourceType: 'module',
      plugins: ['jsx', 'typescript', 'decorators-legacy'],
      errorRecovery: true,
    }) as unknown as Node
  } catch {
    return null
  }

  const s = new MagicString(code)
  let changed = false

  const visit = (node: unknown, component: string | undefined): void => {
    if (Array.isArray(node)) {
      for (const child of node) visit(child, component)
      return
    }
    if (!node || typeof node !== 'object' || typeof (node as Node).type !== 'string') return
    const n = node as Node
    let comp = component

    if ((n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') && isComponentName((n.id as Node | null)?.name)) {
      comp = (n.id as Node).name as string
    } else if (n.type === 'VariableDeclarator' && isComponentName((n.id as Node).name)) {
      // const Card = () => …, const Card = memo(function …), const Card = forwardRef(…)
      visit(n.init, (n.id as Node).name as string)
      return
    } else if (n.type === 'JSXOpeningElement') {
      const name = n.name as Node
      const attrs = (n.attributes as Node[]) ?? []
      const already = attrs.some((a) => a.type === 'JSXAttribute' && (a.name as Node).name === SOURCE_ATTR)
      if (name.type === 'JSXIdentifier' && /^[a-z]/.test(name.name as string) && !already && name.end != null && n.loc) {
        const { line, column } = n.loc.start
        s.appendLeft(
          name.end,
          ` ${SOURCE_ATTR}="${file}:${line}:${column + 1}"` + (comp ? ` ${COMPONENT_ATTR}="${comp}"` : ''),
        )
        changed = true
      }
    }

    for (const key in n) {
      if (key === 'loc' || key === 'start' || key === 'end' || key.endsWith('Comments') || key === 'extra') continue
      const value = n[key]
      if (value && typeof value === 'object') visit(value, comp)
    }
  }

  visit(ast, undefined)

  // Register the module's top-level components (the function or memo/forwardRef
  // object itself → its definition), so framework adapters can tell app
  // components from library ones and link each one to its source.
  const components: Array<[string, number, number]> = []
  const program = (ast as Node).program as Node | undefined
  for (const stmt of (program?.body as Node[]) ?? []) {
    const decl = stmt.type === 'ExportNamedDeclaration' || stmt.type === 'ExportDefaultDeclaration' ? (stmt.declaration as Node | null) : stmt
    if (!decl) continue
    if ((decl.type === 'FunctionDeclaration' || decl.type === 'ClassDeclaration') && isComponentName((decl.id as Node | null)?.name)) {
      components.push([(decl.id as Node).name as string, decl.loc!.start.line, decl.loc!.end.line])
    } else if (decl.type === 'VariableDeclaration') {
      for (const d of (decl.declarations as Node[]) ?? []) {
        const init = d.init as Node | null
        if (isComponentName((d.id as Node).name) && init && /Function|Arrow|Call/.test(init.type)) {
          components.push([(d.id as Node).name as string, d.loc!.start.line, d.loc!.end.line])
        }
      }
    }
  }
  if (components.length) {
    // Line spans per file, so code locations (a timer callback, a helper called
    // from an effect) can be credited to the component they live in.
    const spans = JSON.stringify(components.map(([name, start, end]) => [name, start, end]))
    s.append(`\n;((globalThis.__QT_SPANS__ ??= {})[${JSON.stringify(file)}] = ${spans});\n`)
    const entries = components.map(([name, line]) => `[typeof ${name} !== 'undefined' ? ${name} : null, ${JSON.stringify(name)}, ${line}]`).join(', ')
    s.append(
      `\n;(() => { const r = (globalThis.__QT_COMPONENTS__ ??= new WeakMap()); for (const [c, n, l] of [${entries}]) if (c && (typeof c === 'function' || typeof c === 'object')) r.set(c, { name: n, file: ${JSON.stringify(file)}, line: l }) })();\n`,
    )
    changed = true
  }

  if (!changed) return null
  return { code: s.toString(), map: s.generateMap({ hires: true, source: sourceId, file: sourceId, includeContent: true }) }
}

const SKIP_TAGS = new Set(['script', 'style', 'template', 'noscript', 'html', 'head', 'body'])

/** Annotates the static elements in index.html with their line numbers. */
export function annotateHTML(html: string, file: string): string {
  const bodyAt = html.search(/<body[\s>]/i)
  if (bodyAt < 0) return html
  const lineStarts = [0]
  for (let i = 0; i < html.length; i++) if (html.charCodeAt(i) === 10) lineStarts.push(i + 1)
  const lineOf = (pos: number) => {
    let l = 0
    while (l + 1 < lineStarts.length && lineStarts[l + 1]! <= pos) l++
    return l
  }

  const s = new MagicString(html)
  // Strip comments and raw-text blocks from consideration by blanking them in a copy.
  const scan = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>/gi, (m) => ' '.repeat(m.length))
  const re = /<([a-z][a-z0-9-]*)(?=[\s/>])/gi
  re.lastIndex = bodyAt
  for (let m = re.exec(scan); m; m = re.exec(scan)) {
    const tag = m[1]!.toLowerCase()
    if (SKIP_TAGS.has(tag)) continue
    const line = lineOf(m.index)
    s.appendLeft(m.index + m[0].length, ` ${SOURCE_ATTR}="${file}:${line + 1}:${m.index - lineStarts[line]! + 1}"`)
  }
  return s.toString()
}

// Vue's own elements and framework tags that don't render a DOM element of their own.
const VUE_SKIP = new Set(['template', 'slot', 'component', 'transition', 'transition-group', 'keep-alive', 'teleport', 'suspense'])

/** `src/pages/order-list.vue` → `OrderList`: one SFC is one component. */
export function vueComponentName(file: string): string {
  const base = file.split('/').pop()!.replace(/\.vue$/, '')
  return base.replace(/(^|[-_])(\w)/g, (_, __, c: string) => c.toUpperCase())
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
): { code: string; map: ReturnType<MagicString['generateMap']> } | null {
  const open = /^<template(\s[^>]*)?>/m.exec(code)
  if (!open || /\slang=["'](?!html)/.test(open[1] ?? '')) return null // Pug and friends: skip
  const start = open.index + open[0].length
  const close = code.lastIndexOf('</template>')
  if (close <= start) return null

  const comp = vueComponentName(file)
  const s = new MagicString(code)
  const template = code.slice(start, close)
  // Comments can contain anything that looks like a tag.
  const comments: Array<[number, number]> = []
  for (const m of template.matchAll(/<!--[\s\S]*?-->/g)) comments.push([m.index!, m.index! + m[0].length])
  const inComment = (i: number) => comments.some(([a, b]) => i >= a && i < b)

  let changed = false
  for (const m of template.matchAll(/<([a-z][a-z0-9]*(?:-[a-z0-9]+)*)(?=[\s/>])/g)) {
    const tag = m[1]!
    if (tag.includes('-') || VUE_SKIP.has(tag) || inComment(m.index!)) continue
    const at = start + m.index! + 1 + tag.length
    const before = code.slice(0, start + m.index!)
    const line = before.split('\n').length
    const column = start + m.index! - before.lastIndexOf('\n')
    s.appendLeft(at, ` data-qt-src="${file}:${line}:${column}" data-qt-comp="${comp}"`)
    changed = true
  }
  if (!changed) return null
  return { code: s.toString(), map: s.generateMap({ hires: true, source: sourceId, file: sourceId, includeContent: true }) }
}
