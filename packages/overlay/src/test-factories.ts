import type { FixCheck, Issue, ThreadFrame } from '@quicktrace/core'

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

export function aFixCheck(overrides: Partial<FixCheck> = {}): FixCheck {
  return {
    id: 'checked',
    fingerprint: 'checked',
    kind: 'forced-reflow',
    title: 'Forced reflow in equalize()',
    page: '/',
    unit: 'ms',
    threshold: { needsImprovement: 10, poor: 30 },
    before: 91,
    status: 'fixed',
    trigger: { type: 'load' },
    measuredAt: 0,
    errorsSince: 0,
    startedAt: 0,
    ...overrides,
  }
}

export function aThreadFrame(overrides: Partial<ThreadFrame> = {}): ThreadFrame {
  return { start: 0, duration: 200, blocking: 150, page: '/', slices: [], causes: [], ...overrides }
}
