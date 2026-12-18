import { describe, expect, it } from 'vitest'
import { addLoad, loadTypeOf, type ResourceLike, toLoadSpan } from './loads'

const entry = (overrides: Partial<ResourceLike>): ResourceLike => ({
  name: 'http://localhost:5173/x',
  initiatorType: 'other',
  startTime: 10,
  responseEnd: 50,
  encodedBodySize: 1000,
  ...overrides,
})

describe('loadTypeOf', () => {
  it('names the page itself the document', () => {
    expect(loadTypeOf(entry({ initiatorType: 'navigation' }))).toBe('document')
  })

  it('tells images, fonts, stylesheets and scripts apart by extension', () => {
    expect(loadTypeOf(entry({ name: '/hero.png?v=2' }))).toBe('image')
    expect(loadTypeOf(entry({ name: '/inter.woff2' }))).toBe('font')
    expect(loadTypeOf(entry({ name: '/blocking.css', initiatorType: 'link' }))).toBe('stylesheet')
    expect(loadTypeOf(entry({ name: '/src/main.tsx', initiatorType: 'script' }))).toBe('script')
  })
})

describe('toLoadSpan', () => {
  it('keeps render-blocking files whatever their size', () => {
    const span = toLoadSpan(entry({ name: '/blocking.css', renderBlockingStatus: 'blocking', encodedBodySize: 40 }))
    expect(span).toMatchObject({ name: 'blocking.css', type: 'stylesheet', isRenderBlocking: true })
  })

  it('keeps images big enough to matter', () => {
    expect(toLoadSpan(entry({ name: '/heavy-hero.png', encodedBodySize: 4_500_000 }))?.name).toBe('heavy-hero.png')
  })

  it('leaves out the many small modules a dev server sends', () => {
    expect(toLoadSpan(entry({ name: '/src/App.tsx', initiatorType: 'script' }))).toBeUndefined()
    expect(toLoadSpan(entry({ name: '/icon.svg', encodedBodySize: 900 }))).toBeUndefined()
  })
})

describe('addLoad', () => {
  it('keeps loads in start order without repeats', () => {
    const late = toLoadSpan(entry({ name: '/b.css', renderBlockingStatus: 'blocking', startTime: 30 }))!
    const early = toLoadSpan(entry({ name: '/a.css', renderBlockingStatus: 'blocking', startTime: 5 }))!
    const loads = addLoad(addLoad(addLoad([], late), early), late)
    expect(loads.map((load) => load.name)).toEqual(['a.css', 'b.css'])
  })
})
