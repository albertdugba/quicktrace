import type { Issue } from '@quicktrace/core'

// Test-only builders: small, explicit inputs with only the fields a test cares about overridden.

let sequence = 0

export function anIssue(overrides: Partial<Issue> = {}): Issue {
  sequence++
  return {
    id: `i${sequence}`,
    fingerprint: `f${sequence}`,
    kind: 'slow-interaction',
    title: 'x',
    value: 300,
    unit: 'ms',
    threshold: { needsImprovement: 200, poor: 500 },
    severity: 'needs-improvement',
    page: '/',
    details: {},
    firstSeen: 0,
    lastSeen: 0,
    count: 1,
    ...overrides,
  } as Issue
}
