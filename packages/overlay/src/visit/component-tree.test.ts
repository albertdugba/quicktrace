import { describe, expect, it } from 'vitest'
import { anIssue } from '../test-factories'
import { badgeFor, buildComponentTree, visibleRows } from './component-tree'

const names = (rows: ReturnType<typeof visibleRows>) =>
  rows.map((row) => `${'  '.repeat(row.depth)}${row.node.name}${row.node.text ? ` ${row.node.text}` : ''}`)

describe('buildComponentTree', () => {
  it('nests components by ownership and hangs the element an issue is about under its component', () => {
    const click = anIssue({ kind: 'slow-interaction' })
    const tree = buildComponentTree([
      { path: ['App', 'BoxGrid'], element: { tag: 'button', text: 'Resize' }, issue: click },
      { path: ['App', 'Footer'] },
    ])
    expect(names(visibleRows(tree, new Set()))).toEqual(['App', '  BoxGrid', '    button Resize', '  Footer'])
    expect(tree[0]!.children[0]!.children[0]!.issues).toEqual([click])
  })

  it('opens branches with problems and keeps quiet ones closed until toggled', () => {
    const tree = buildComponentTree([{ path: ['Header', 'Logo'] }, { path: ['Card'], issue: anIssue() }])
    expect(names(visibleRows(tree, new Set()))).toEqual(['Card', 'Header'])
    expect(names(visibleRows(tree, new Set([tree[1]!.key])))).toEqual(['Card', 'Header', '  Logo'])
  })

  it('gives code with nowhere else to go a node named after the function', () => {
    const reflow = anIssue({ kind: 'forced-reflow' })
    const [node] = buildComponentTree([{ path: [], code: 'resizeBoxes()', issue: reflow }])
    expect(node).toMatchObject({ type: 'code', name: 'resizeBoxes()', issues: [reflow] })
  })

  it('merges instances of the same component under the same parent', () => {
    const tree = buildComponentTree([{ path: ['List', 'Row'] }, { path: ['List', 'Row'] }])
    expect(tree[0]!.children).toHaveLength(1)
  })
})

describe('badgeFor', () => {
  it('names the worst issue in plain words and counts the rest', () => {
    const shift = anIssue({ kind: 'layout-shift', severity: 'needs-improvement' })
    const blocking = anIssue({ kind: 'render-blocking', severity: 'poor' })
    expect(badgeFor([shift, blocking])).toEqual({ text: 'blocks paint +1', severity: 'poor' })
  })

  it('tells slow typing from a slow click', () => {
    expect(badgeFor([anIssue({ kind: 'slow-interaction', details: { event: 'keydown' } })])?.text).toBe('slow typing')
    expect(badgeFor([anIssue({ kind: 'oversized-image', value: 6.6 })])?.text).toBe('7× too big')
  })
})
