/**
 * The Issue model is the contract shared by the browser runtime, the overlay,
 * the dev-server bridge, the MCP tools and (later) CI. Everything in here must
 * stay JSON-serialisable: no DOM nodes, no functions.
 */

export type IssueKind =
  | 'slow-interaction'
  | 'layout-shift'
  | 'slow-lcp'
  | 'long-frame'
  | 'forced-reflow'
  | 'heavy-resource'
  | 'oversized-image'
  | 'render-blocking'
  | 'slow-render'

/** Mirrors the web-vitals rating scale. Issues are only raised above "good". */
export type Severity = 'needs-improvement' | 'poor'

/** A stretch of the performance timeline, in ms since the page started. */
export interface TimeSpan {
  start: number
  end: number
}

export type Unit = 'ms' | 'score' | 'bytes' | 'ratio'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

/** A location in the user's original source code. */
export interface SourceLocation {
  /** Path relative to the project root, e.g. `src/components/Card.tsx`. */
  file: string
  line: number
  column: number
  functionName?: string
  /** A few lines of original source around `line`, when the source map has them. */
  snippet?: { startLine: number; lines: string[] }
}

export interface ElementRef {
  /** A CSS selector that should find the element again. */
  selector: string
  tagName: string
  /** Short human label, e.g. `button "Save changes"`. */
  label: string
  /** Component that rendered it (from the build plugin), e.g. `SettingsForm`. */
  component?: string
  /** Filled in when the build plugin annotated the element with its source. */
  source?: SourceLocation
}

/** One script that ran inside a long animation frame (from the LoAF API). */
export interface ScriptAttribution {
  invoker: string
  invokerType: string
  sourceURL: string
  functionName: string
  charPosition: number
  /** Exact line/column of the function in the served module, when the browser reports them. */
  line?: number
  column?: number
  duration: number
  forcedLayoutDuration: number
  /** Set when the script belongs to a dependency (e.g. `preact`) rather than app code. */
  library?: string
  /** Original location, resolved through the module's source map. */
  source?: SourceLocation
}

/** One frame of a call stack, resolved to original source when possible. */
export interface CodeFrame {
  functionName: string
  source?: SourceLocation
  /** Dependency the frame belongs to (e.g. `react-dom`), if not app code. */
  library?: string
}

/** A function found hot by the CPU sampler (JS Self-Profiling API). */
export interface HotFrame extends CodeFrame {
  /** CPU samples this estimate is based on (few samples = rough estimate). */
  samples?: number
  /** Time with this function anywhere on the stack. */
  totalMs: number
  /** Time with this function at the top of the app's part of the stack. */
  selfMs: number
}

/** One phase of an interaction and what filled it. */
export interface InteractionPhase {
  name: 'Input delay' | 'Processing' | 'Presentation'
  ms: number
  /** Scripts and rendering work inside this phase, longest first. */
  parts: Array<{ label: string; ms: number; source?: SourceLocation; library?: string }>
  /** Time in this phase that no recorded script or rendering step accounts for. */
  unattributedMs: number
}

/** Render activity of one component during an issue (framework adapters). */
export interface RenderSummary {
  component: string
  count: number
  selfMs: number
  /** Why it rendered: `state`, `context`, `props.query`, `parent`, `mount`. */
  reasons: string[]
  /** The component whose state change started the update. */
  isTrigger?: boolean
  /** Compiled by React Compiler (already memoised automatically). */
  compiled?: boolean
  source?: SourceLocation
}

export interface Threshold {
  needsImprovement: number
  poor: number
}

export interface Issue {
  id: string
  /** Stable across repeats of the same problem; used for dedupe and ignore rules. */
  fingerprint: string
  kind: IssueKind
  severity: Severity
  title: string
  /** The worst value observed for this fingerprint. */
  value: number
  unit: Unit
  threshold: Threshold
  /** Page path where it was observed. */
  page: string
  element?: ElementRef
  /** For layout shifts: the element whose insertion above the moved content caused it. */
  culprit?: ElementRef
  /**
   * The app component the issue belongs to when it can't be read from an
   * element: the component whose code contains the call site or hot function.
   */
  component?: string
  /** Extra elements involved, e.g. every node that moved in a layout shift. */
  relatedElements?: ElementRef[]
  scripts?: ScriptAttribution[]
  /** The exact line responsible, when known (e.g. the layout read that forced a reflow). */
  callSite?: CodeFrame
  /** App call stack leading to `callSite`, innermost first. */
  stack?: CodeFrame[]
  /** Hottest functions while the issue happened, from CPU sampling. */
  profile?: HotFrame[]
  /** Components rendered while the issue happened, costliest first. */
  renders?: RenderSummary[]
  /** For interactions: each phase and what filled it. */
  phases?: InteractionPhase[]
  /** When the latest occurrence happened, on the performance timeline (ms since page start). */
  at?: TimeSpan
  resourceURL?: string
  /** Kind-specific measurements (breakdowns, sizes, ratios...). */
  details: Record<string, number | string | boolean>
  firstSeen: number
  lastSeen: number
  count: number
}

export interface VitalReading {
  value: number
  rating: 'good' | 'needs-improvement' | 'poor'
}

export interface VitalsSnapshot {
  inp?: VitalReading
  cls?: VitalReading
  lcp?: VitalReading
}

/**
 * The conditions numbers were measured under. Dev builds, missing browser APIs
 * and sampling limits change what the numbers mean, so every consumer (panel,
 * AI prompt, MCP tools) shows them alongside the data.
 */
export interface Capabilities {
  build: 'development' | 'production' | 'unknown'
  browser: {
    name: 'Chrome' | 'Edge' | 'Firefox' | 'Safari' | 'Other'
    eventTiming: boolean
    layoutShift: boolean
    longAnimationFrames: boolean
    softNavigations: boolean
  }
  profiler: { active: boolean; sampleIntervalMs?: number }
  react?: {
    version?: string
    build: 'development' | 'production' | 'profiling'
    /** Component timings exist only in development and profiling builds. */
    timings: boolean
    strictMode: boolean
    /** At least one component compiled by React Compiler was seen. */
    compiler: boolean
  }
}

/**
 * What has to happen again before a fix can be judged:
 * - `load`: the page loads again (LCP, assets, load-time shifts)
 * - `interaction`: the developer repeats the gesture on the element
 * - `recurring`: the problem repeated on its own about every `everyMs`
 * - `repeat`: a one-off; any interaction on the page gives it a chance to recur
 */
export type FixTrigger =
  | { type: 'load' }
  | { type: 'interaction'; selector: string; label: string; gesture: string }
  | { type: 'recurring'; everyMs: number }
  | { type: 'repeat'; selector?: string; label?: string }

/**
 * `measured`: the same problem was measured again, and `after` is that value.
 * `not-repeated`: its trigger happened again and the problem did not.
 */
export type FixEvidence = 'measured' | 'not-repeated'

/** A check of whether an edit fixed an issue, kept across reloads of the tab. */
export interface FixCheck {
  /** The issue's id, stable across reloads for the same fingerprint. */
  id: string
  fingerprint: string
  kind: IssueKind
  title: string
  page: string
  unit: Unit
  threshold: Threshold
  /** The worst value before the fix. */
  before: number
  /** Source file the problem was traced to: a recurrence of the same kind there is the same problem. */
  file?: string
  /** Where the element it was measured on was rendered from, when the build plugin says. */
  renderedIn?: string
  /** `unverified`: the numbers look fixed, but the page broke, so they prove nothing. */
  status: 'waiting' | 'fixed' | 'still-slow' | 'unverified'
  /** Why the check is unverified. */
  reason?: string
  evidence?: FixEvidence
  after?: number
  trigger: FixTrigger
  /** Until when the problem was being measured before the fix; errors from before then are not the edit's. Epoch ms, like the times below. */
  measuredAt: number
  /** Errors raised before this don't count against the fix. */
  errorsSince: number
  startedAt: number
  settledAt?: number
}
