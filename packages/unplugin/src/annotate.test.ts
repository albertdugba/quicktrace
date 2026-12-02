import { describe, expect, it } from 'vitest'
import { annotateHTML, annotateJSX, annotateVue, vueComponentName } from './annotate'

const jsx = (code: string) => annotateJSX(code, 'src/Card.tsx')?.code ?? null

describe('annotateJSX', () => {
  it('tags an intrinsic element with its file, line and column', () => {
    const out = jsx('const x = <div>hi</div>')
    expect(out).toContain('<div data-qt-src="src/Card.tsx:1:11">')
  })

  it('names the component an element belongs to', () => {
    const out = jsx('export function Card() {\n  return <section />\n}')
    expect(out).toContain('<section data-qt-src="src/Card.tsx:2:10" data-qt-comp="Card" />')
  })

  it('names components declared as arrow functions and memo wrappers by their variable', () => {
    expect(jsx('const Row = () => <li />')).toContain('data-qt-comp="Row"')
    expect(jsx('const Row = memo(function Inner() { return <li /> })')).toContain('data-qt-comp="Row"')
  })

  it('leaves component elements alone, since they may not forward props', () => {
    const out = jsx('const App = () => <Card title="x" />')
    expect(out).not.toContain('<Card data-qt-src')
  })

  it("doesn't tag an element twice", () => {
    const out = jsx('const x = <div data-qt-src="a:1:1" />')
    expect(out).toBeNull()
  })

  it('registers top-level components with their definition line', () => {
    const out = jsx('export function Card() {\n  return <div />\n}')
    expect(out).toContain('[typeof Card !== \'undefined\' ? Card : null, "Card", 1]')
    expect(out).toContain('globalThis.__QT_SPANS__ ??= {})["src/Card.tsx"] = [["Card",1,3]]')
  })

  it("doesn't register lowercase helpers or plain values", () => {
    expect(jsx('export const config = { a: 1 }\nexport function helper() { return 1 }')).toBeNull()
  })

  it('returns null for code without JSX or components', () => {
    expect(jsx('export const a = 1')).toBeNull()
  })

  it('maps back to the given source id', () => {
    const result = annotateJSX('const x = <div />', 'src/a.tsx', '/abs/src/a.tsx')
    const source = new URL(result!.map.sources[0]!, 'file:///abs/src/a.tsx').pathname
    expect(source).toBe('/abs/src/a.tsx')
  })
})

describe('annotateHTML', () => {
  it('tags elements in the body with their line and column', () => {
    const html = '<html>\n<body>\n  <main><p>Hi</p></main>\n</body>\n</html>'
    const out = annotateHTML(html, 'index.html')
    expect(out).toContain('<main data-qt-src="index.html:3:3">')
    expect(out).toContain('<p data-qt-src="index.html:3:9">')
  })

  it('skips the head, scripts and comments', () => {
    const html = '<head><title>x</title></head><body><!-- <div> --><script>"<span>"</script></body>'
    expect(annotateHTML(html, 'index.html')).not.toContain('data-qt-src')
  })

  it('leaves documents without a body unchanged', () => {
    expect(annotateHTML('<div></div>', 'x.html')).toBe('<div></div>')
  })
})

describe('vueComponentName', () => {
  it('names a single-file component after its file in PascalCase', () => {
    expect(vueComponentName('src/pages/order-list.vue')).toBe('OrderList')
    expect(vueComponentName('src/Board.vue')).toBe('Board')
    expect(vueComponentName('src/user_card.vue')).toBe('UserCard')
  })
})

describe('annotateVue', () => {
  const sfc = (template: string) => `<script setup>\nconst a = 1\n</script>\n<template>\n${template}\n</template>\n`

  it('tags plain elements with source and component', () => {
    const out = annotateVue(sfc('  <div class="x"><span /></div>'), 'src/OrderRow.vue')?.code
    expect(out).toContain('<div data-qt-src="src/OrderRow.vue:5:3" data-qt-comp="OrderRow" class="x">')
    expect(out).toContain('<span data-qt-src="src/OrderRow.vue:5:18" data-qt-comp="OrderRow" />')
  })

  it('leaves child components, framework tags and comments alone', () => {
    const out = annotateVue(sfc('<router-link /><transition /><!-- <div> -->'), 'src/Nav.vue')
    expect(out).toBeNull()
  })

  it('skips templates in other languages', () => {
    expect(annotateVue('<template lang="pug">\ndiv\n</template>', 'src/A.vue')).toBeNull()
  })

  it('skips files without a template', () => {
    expect(annotateVue('<script setup>\nconst a = 1\n</script>', 'src/A.vue')).toBeNull()
  })
})
