import { describe, expect, it } from 'vitest'
import { aLoAFScript, aScript, location } from '../../test-factories'
import { describeScript, forcedLayoutMs, scriptKey, toAttribution } from './scripts'

describe('forcedLayoutMs', () => {
  it('adds the split style and layout fields where the browser has them', () => {
    const script = aLoAFScript({ forcedStyleDuration: 3, forcedLayoutDuration: 9, forcedStyleAndLayoutDuration: 99 })
    expect(forcedLayoutMs(script)).toBe(12)
  })

  it('falls back to the combined field in older browsers', () => {
    expect(forcedLayoutMs(aLoAFScript({ forcedStyleAndLayoutDuration: 40 }))).toBe(40)
  })
})

describe('toAttribution', () => {
  it('rounds durations and drops zero line numbers', () => {
    const attribution = toAttribution(
      aLoAFScript({ duration: 120.6, sourceLine: 0, forcedStyleAndLayoutDuration: 4.4 }),
    )
    expect(attribution).toMatchObject({ duration: 121, forcedLayoutDuration: 4, line: undefined })
  })
})

describe('describeScript', () => {
  it('names app code by its function', () => {
    expect(describeScript(aScript({ functionName: 'save' }))).toBe('save()')
  })

  it('prefers the source-mapped function name', () => {
    const script = aScript({ functionName: 'a', source: { ...location('src/app.ts', 3), functionName: 'saveDraft' } })
    expect(describeScript(script)).toBe('saveDraft()')
  })

  it('names library code with its library', () => {
    expect(describeScript(aScript({ functionName: 'flush', library: 'react-dom' }))).toBe('flush (react-dom)')
    expect(describeScript(aScript({ functionName: '', library: 'react-dom' }))).toBe('react-dom')
  })

  it('falls back to the invoker for anonymous scripts', () => {
    expect(describeScript(aScript({ functionName: '', invoker: 'TimerHandler:setTimeout' }))).toBe(
      'TimerHandler:setTimeout',
    )
  })
})

describe('scriptKey', () => {
  it('is the same for the same function in the same file', () => {
    expect(scriptKey(aScript())).toBe(scriptKey(aScript({ duration: 999 })))
  })
})
