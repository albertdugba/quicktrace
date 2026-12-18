import { describe, expect, it } from 'vitest'
import { createAgentActivity } from './activity'

describe('createAgentActivity', () => {
  it('keeps the latest tool call and tells listeners', () => {
    const activity = createAgentActivity(() => 1000)
    const heard: unknown[] = []
    activity.subscribe((call) => heard.push(call))

    activity.record('list_issues')
    activity.record('get_issue')

    expect(activity.latest()).toEqual({ tool: 'get_issue', at: 1000 })
    expect(heard).toHaveLength(2)
  })

  it('has nothing to report before an agent calls', () => {
    expect(createAgentActivity().latest()).toBeUndefined()
  })
})
