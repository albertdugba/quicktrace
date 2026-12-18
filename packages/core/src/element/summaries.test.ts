import { describe, expect, it } from 'vitest'
import { anIssue } from '../test-factories'
import { issuesInside } from './summaries'

/** A stand-in element: `contains` answers from a fixed list of descendants. */
function fakeElement(descendants: object[] = []): Element {
  return { contains: (node: object) => descendants.includes(node) } as unknown as Element
}

describe('issuesInside', () => {
  it('keeps only issues seen on the element or inside it', () => {
    const child = fakeElement()
    const watched = fakeElement([child])
    const elsewhere = fakeElement()
    const onChild = anIssue({ id: 'on-child' })
    const onOtherElement = anIssue({ id: 'elsewhere' })
    const elementsById: Record<string, Element[]> = { 'on-child': [child], elsewhere: [elsewhere] }

    const store = { list: () => [onChild, onOtherElement], elementsFor: (id: string) => elementsById[id] ?? [] }

    expect(issuesInside(watched, store).map((issue) => issue.id)).toEqual(['on-child'])
  })
})
