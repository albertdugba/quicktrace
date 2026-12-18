import type { AgentCall } from '@quicktrace/core'

// An agent that called within this window is working with the page now; after the longer one, it has moved on.
const ACTIVE_MS = 60_000
const RECENT_MS = 15 * 60_000

const DOING: Record<string, string> = {
  list_issues: 'reading the issues',
  get_issue: 'reading an issue',
  verify_fix: 'checking a fix',
  wait_for_fix_check: 'waiting for a fix check',
}

export interface AgentStatus {
  text: string
  isActive: boolean
}

/** "Agent reading an issue" while a coding agent works with this page, "Agent idle · 5m" after, nothing once it's gone. */
export function agentStatus(call: AgentCall | undefined, now: number): AgentStatus | undefined {
  if (!call) return undefined
  const since = now - call.at
  if (since > RECENT_MS) return undefined
  if (since <= ACTIVE_MS) return { text: `Agent ${DOING[call.tool] ?? 'working'}`, isActive: true }
  return { text: `Agent idle · ${Math.round(since / 60_000)}m`, isActive: false }
}
