import { describe, expect, it } from 'vitest'
import { anIssue, aThreadFrame } from '../../test-factories'
import { freezeParts } from './freeze-parts'

const frame = aThreadFrame({
  causes: ['reflow', 'render'],
  slices: [
    { label: 'oninput', kind: 'script', offset: 0, duration: 210, forcedLayout: 80 },
    { label: 'Rendering', kind: 'render', offset: 210, duration: 17, forcedLayout: 0 },
  ],
})
const reflow = anIssue({ kind: 'forced-reflow', fingerprint: 'reflow', value: 91, details: { layoutReads: 120 } })
const render = anIssue({ kind: 'slow-render', fingerprint: 'render', value: 75 })

describe('freezeParts', () => {
  it('splits a freeze so its parts add up to the time measured', () => {
    expect(freezeParts(reflow, [reflow, render], frame).map((part) => [part.label, part.ms])).toEqual([
      ['Rendering components', 75],
      ['Layout, 120 times', 91],
      ['Other code', 44],
      ['Drawing', 17],
    ])
  })

  it('marks only the part the issue is about', () => {
    const culprits = freezeParts(render, [reflow, render], frame).filter((part) => part.isCulprit)
    expect(culprits.map((part) => part.label)).toEqual(['Rendering components'])
  })

  it('never claims more render time than the script had left', () => {
    const slow = anIssue({ kind: 'slow-render', fingerprint: 'render', value: 900 })
    expect(freezeParts(slow, [reflow, slow], frame)[0]?.ms).toBe(119)
  })
})
