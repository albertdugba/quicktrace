import { afterEach, describe, expect, it } from 'vitest'
import { componentAt, ownerComponent } from './components'

const globals = globalThis as { __QT_SPANS__?: unknown }

describe('component attribution from code locations', () => {
  afterEach(() => delete globals.__QT_SPANS__)

  it('finds the component whose definition contains a line', () => {
    globals.__QT_SPANS__ = {
      'src/Poller.tsx': [
        ['Poller', 12, 30],
        ['Row', 32, 40],
      ],
    }
    expect(componentAt('src/Poller.tsx', 20)).toBe('Poller')
    expect(componentAt('src/Poller.tsx', 35)).toBe('Row')
    expect(componentAt('src/Poller.tsx', 6)).toBeUndefined() // module-level helper
  })

  it('skips helpers outside components and credits the caller', () => {
    globals.__QT_SPANS__ = { 'src/Poller.tsx': [['Poller', 12, 30]] }
    const location = (line: number) => ({ file: 'src/Poller.tsx', line, column: 1 })
    const owner = ownerComponent({
      profile: [
        { functionName: 'parseFeed', samples: 19, totalMs: 190, selfMs: 190, source: location(6) },
        { functionName: '(anonymous)', samples: 19, totalMs: 190, selfMs: 0, source: location(20) },
      ],
    })
    expect(owner).toBe('Poller')
  })

  it('returns nothing without the bundler plugin', () => {
    expect(
      ownerComponent({ callSite: { functionName: 'f', source: { file: 'a.ts', line: 1, column: 1 } } }),
    ).toBeUndefined()
  })
})

describe('component names from custom-element hosts', () => {
  it('names the nearest custom element, without its prefix', async () => {
    const { hostComponentOf } = await import('./dom')
    const makeElement = (tag: string, parent?: Element): Element =>
      ({ tagName: tag.toUpperCase(), parentElement: parent ?? null }) as unknown as Element
    const host = makeElement('app-order-list')
    expect(hostComponentOf(makeElement('input', makeElement('div', host)))).toBe('OrderList')
    expect(hostComponentOf(makeElement('div'))).toBeUndefined()
  })
})
