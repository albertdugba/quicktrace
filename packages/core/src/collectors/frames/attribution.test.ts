import { describe, expect, it } from 'vitest'
import { aHotFrame, aScript, location } from '../../test-factories'
import { callSiteOf } from './forced-reflow'
import { hotFunctionName } from './long-frame'

describe('hotFunctionName', () => {
  it('names the hottest named app function', () => {
    const profile = [
      aHotFrame({ functionName: 'commitRoot', library: 'react-dom' }),
      aHotFrame({ functionName: '(anonymous)', source: location('src/a.ts', 3) }),
      aHotFrame({ functionName: 'crunch' }),
    ]
    expect(hotFunctionName(profile)).toBe('crunch()')
  })

  it('names an anonymous callback by its file and line', () => {
    const profile = [aHotFrame({ functionName: '(anonymous)', source: location('src/lib/poll.ts', 8) })]
    expect(hotFunctionName(profile)).toBe('poll.ts:8')
  })

  it('is undefined when only library code was sampled', () => {
    expect(hotFunctionName([aHotFrame({ library: 'react-dom' })])).toBeUndefined()
  })
})

describe('callSiteOf', () => {
  it('uses the script itself when it is app code', () => {
    const script = aScript({ source: location('src/Board.tsx', 21) })
    expect(callSiteOf(script, [])).toEqual({ functionName: 'save', source: location('src/Board.tsx', 21) })
  })

  it('falls back to the hottest sampled app function when a library was running', () => {
    const script = aScript({ library: 'react-dom', source: location('node_modules/react-dom/x.js', 1) })
    const profile = [aHotFrame({ functionName: 'measure', source: location('src/Grid.tsx', 9) })]
    expect(callSiteOf(script, profile)).toEqual({ functionName: 'measure', source: location('src/Grid.tsx', 9) })
  })

  it('is undefined when nothing points at app code', () => {
    expect(callSiteOf(aScript({ library: 'react-dom' }), [])).toBeUndefined()
  })
})
