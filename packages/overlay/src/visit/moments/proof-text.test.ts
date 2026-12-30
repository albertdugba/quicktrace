import { describe, expect, it } from 'vitest'
import { aFixCheck } from '../../test-factories'
import { proofHeadline } from './proof-text'

describe('proofHeadline', () => {
  it('leads with the time won', () => {
    expect(proofHeadline(aFixCheck({ after: 4 }))).toBe('Fixed: 87ms faster')
  })

  it('claims only the budget when the problem never came back to be measured', () => {
    expect(proofHeadline(aFixCheck())).toBe('Fixed: now under 10ms')
  })
})
