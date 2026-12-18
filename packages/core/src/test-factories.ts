import type { HotFrame, Issue, ScriptAttribution, SourceLocation } from '@quicktrace/protocol'
import type { EventTimingEntry, LoAFEntry, LoAFScript } from './loaf'

// Test-only builders: small, explicit inputs with only the fields a test cares about overridden.

let sequence = 0

export const location = (file: string, line: number): SourceLocation => ({ file, line, column: 1 })

export function anIssue(overrides: Partial<Issue> = {}): Issue {
  sequence++
  return {
    id: `i${sequence}`,
    fingerprint: `f${sequence}`,
    kind: 'slow-interaction',
    title: 'x',
    value: 100,
    unit: 'ms',
    threshold: { needsImprovement: 200, poor: 500 },
    severity: 'poor',
    page: '/',
    details: {},
    firstSeen: 0,
    lastSeen: 0,
    count: 1,
    ...overrides,
  } as Issue
}

export function anEvent(overrides: Partial<EventTimingEntry> = {}): EventTimingEntry {
  return {
    name: 'click',
    interactionId: 1,
    startTime: 0,
    duration: 200,
    processingStart: 10,
    processingEnd: 150,
    ...overrides,
  } as EventTimingEntry
}

export function aLoAFScript(overrides: Partial<LoAFScript> = {}): LoAFScript {
  return {
    invoker: 'BUTTON#save.onclick',
    invokerType: 'event-listener',
    sourceURL: 'http://localhost/src/app.ts',
    sourceFunctionName: 'save',
    sourceCharPosition: 10,
    duration: 120,
    startTime: 0,
    forcedStyleAndLayoutDuration: 0,
    ...overrides,
  }
}

export function aLoAFEntry(overrides: Partial<LoAFEntry> = {}): LoAFEntry {
  return {
    name: 'long-animation-frame',
    entryType: 'long-animation-frame',
    startTime: 1000,
    duration: 120,
    blockingDuration: 70,
    renderStart: 0,
    styleAndLayoutStart: 0,
    scripts: [],
    ...overrides,
  } as LoAFEntry
}

export function aScript(overrides: Partial<ScriptAttribution> = {}): ScriptAttribution {
  return {
    invoker: 'BUTTON#save.onclick',
    invokerType: 'event-listener',
    sourceURL: 'http://localhost/src/app.ts',
    functionName: 'save',
    charPosition: 10,
    duration: 120,
    forcedLayoutDuration: 0,
    ...overrides,
  }
}

export function aHotFrame(overrides: Partial<HotFrame> = {}): HotFrame {
  return { functionName: 'work', totalMs: 50, selfMs: 50, ...overrides }
}
