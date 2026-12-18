import { describe, expect, it } from 'vitest'
import { agentStatus } from './agent-status'

describe('agentStatus', () => {
  it('says what the agent is doing right after a call', () => {
    expect(agentStatus({ tool: 'verify_fix', at: 1000 }, 5000)).toEqual({
      text: 'Agent checking a fix',
      isActive: true,
    })
  })

  it('turns idle after a minute and disappears after a while', () => {
    expect(agentStatus({ tool: 'get_issue', at: 0 }, 5 * 60_000)).toEqual({ text: 'Agent idle · 5m', isActive: false })
    expect(agentStatus({ tool: 'get_issue', at: 0 }, 60 * 60_000)).toBeUndefined()
  })

  it('says nothing when no agent has called', () => {
    expect(agentStatus(undefined, 0)).toBeUndefined()
  })
})
