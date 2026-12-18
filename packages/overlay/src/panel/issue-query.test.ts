import { describe, expect, it } from 'vitest'
import { anIssue } from '../test-factories'
import { matchesQuery, parseQuery } from './issue-query'

const where = (file: string, functionName: string) => {
  const source = { file, line: 3, column: 1 }
  return { ...source, functionName, source }
}

describe('parseQuery', () => {
  it('pulls qualifiers out and leaves the rest as text', () => {
    expect(parseQuery('kind:reflow  file:Card resize')).toEqual({
      qualifiers: [
        { name: 'kind', value: 'reflow' },
        { name: 'file', value: 'card' },
      ],
      text: 'resize',
    })
  })

  it('keeps unknown name:value words as text, so URLs still search', () => {
    expect(parseQuery('https://cdn.example.com').text).toBe('https://cdn.example.com')
  })
})

describe('matchesQuery', () => {
  const reflow = anIssue({ kind: 'forced-reflow', severity: 'poor', callSite: where('/src/Card.tsx', 'Card') })
  const click = anIssue({ kind: 'slow-interaction', page: '/checkout' })

  it('matches a kind by a word in its name', () => {
    const query = parseQuery('kind:reflow')
    expect(matchesQuery(reflow, query, '')).toBe(true)
    expect(matchesQuery(click, query, '')).toBe(false)
  })

  it('needs every qualifier to match', () => {
    expect(matchesQuery(reflow, parseQuery('file:card is:poor'), '')).toBe(true)
    expect(matchesQuery(reflow, parseQuery('file:card is:warn'), '')).toBe(false)
  })

  it('filters by component and page', () => {
    expect(matchesQuery(reflow, parseQuery('component:card'), '')).toBe(true)
    expect(matchesQuery(click, parseQuery('page:checkout'), '')).toBe(true)
  })

  it('matches the leftover text against the search text', () => {
    expect(matchesQuery(reflow, parseQuery('kind:reflow resize'), 'resizeBoxes')).toBe(true)
    expect(matchesQuery(reflow, parseQuery('kind:reflow resize'), 'other')).toBe(false)
  })
})
