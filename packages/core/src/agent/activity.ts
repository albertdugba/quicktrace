import { observableValue } from '../observable-value'

/** The latest tool a coding agent ran in this page over MCP, and when, as an epoch time. */
export interface AgentCall {
  tool: string
  at: number
}

export interface AgentActivity {
  latest: () => AgentCall | undefined
  subscribe: (listener: (call: AgentCall | undefined) => void) => () => void
  record: (tool: string) => void
}

/** Remembers the last agent tool call, so the panel can say an agent is working with this page. */
export function createAgentActivity(now: () => number = Date.now): AgentActivity {
  const latest = observableValue<AgentCall | undefined>(undefined)
  return {
    latest: latest.get,
    subscribe: latest.subscribe,
    record: (tool) => latest.set({ tool, at: now() }),
  }
}
