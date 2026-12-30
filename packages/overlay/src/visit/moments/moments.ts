import { buildFixes, type Fix, type FixCheck, type Issue, type Severity, type ThreadFrame } from '@quicktrace/core'
import { sinceVisitStart } from '../moment'
import { type Place, placeOf, placeOfCheck, type Visit } from './place'

export interface MomentCost {
  verb: 'froze' | 'took'
  ms: number
  budget: number
  severity: Severity
  was?: number
}

export interface Moment extends Place {
  when: string
  cost?: MomentCost
  fixes: Fix[]
  proved: FixCheck[]
}

export interface MomentInput extends Visit {
  issues: Issue[]
  frames: ThreadFrame[]
  fixChecks: FixCheck[]
  route: string
}

const FREEZE_BUDGET_MS = 50
const FREEZE_POOR_MS = 200
const SAME_GO_MS = 1000

interface Entry {
  place: Place
  fixes: Fix[]
  proved: FixCheck[]
}

export function buildMoments(input: MomentInput): Moment[] {
  const entries = new Map<string, Entry>()
  const entryFor = (place: Place) => {
    const entry = entries.get(place.key) ?? { place, fixes: [], proved: [] }
    const named = entry.place.type === 'typing' ? entry.place : place
    entry.place = { ...named, at: latest(entry.place.at, place.at) }
    entries.set(place.key, entry)
    return entry
  }

  for (const fix of mergeAlike(buildFixes(input.issues))) entryFor(placeOfFix(fix, input)).fixes.push(fix)

  const open = new Set(input.issues.map((issue) => issue.id))
  for (const check of input.fixChecks) {
    if (check.status !== 'fixed' || open.has(check.id)) continue
    if (input.route !== 'all' && check.page !== input.route) continue
    entryFor(placeOfCheck(check)).proved.push(check)
  }

  return [...entries.values()]
    .sort((left, right) => arrivedAt(right, input) - arrivedAt(left, input))
    .map(({ place, fixes, proved }) => ({
      ...place,
      when: whenText(place, input),
      cost: costOf(fixes, proved.length > 0, input.frames),
      fixes: freezesFirst(fixes, input.frames),
      proved,
    }))
}

const latest = (left: number | undefined, right: number | undefined) =>
  left === undefined || right === undefined ? (left ?? right) : Math.max(left, right)

export function leadIssues(moments: Moment[]): Issue[] {
  return moments.flatMap((moment) => moment.fixes.map((fix) => fix.primary))
}

function freezesFirst(fixes: Fix[], frames: ThreadFrame[]): Fix[] {
  const isFreeze = (fix: Fix) => freezeOf(fix.issues, frames) !== undefined
  return [...fixes.filter(isFreeze), ...fixes.filter((fix) => !isFreeze(fix))]
}

function placeOfFix(fix: Fix, visit: Visit): Place {
  const places = fix.issues.map((issue) => placeOf(issue, visit))
  return places.find((place) => place.type !== 'later') ?? places[0]!
}

function mergeAlike(fixes: Fix[]): Fix[] {
  const byLook = new Map<string, Fix>()
  for (const fix of fixes) {
    const look = `${fix.primary.page}|${fix.action}|${fix.where?.file}:${fix.where?.line}`
    const first = byLook.get(look)
    byLook.set(look, first ? { ...first, issues: [...first.issues, ...fix.issues] } : fix)
  }
  return [...byLook.values()]
}

function arrivedAt({ place, fixes }: Entry, visit: Visit): number {
  const own = fixes.flatMap((fix) => fix.issues).filter((issue) => placeOf(issue, visit).key === place.key)
  return Math.max(Number.NEGATIVE_INFINITY, ...own.map((issue) => issue.firstSeen))
}

function whenText(place: Place, { page, visitStart, timeline, route }: MomentInput): string {
  const suffix = route === 'all' && place.type !== 'opening' ? ` · ${place.page}` : ''
  if (place.type === 'opening') {
    const shown = place.page === page ? sinceVisitStart(timeline.largestPaint, visitStart) : undefined
    return shown ? `Main content shown after ${shown}` : 'As the page loaded'
  }
  const since = place.page === page ? sinceVisitStart(place.at, visitStart) : undefined
  return `${since ? `${since} into the visit` : 'Earlier'}${suffix}`
}

export function busyMs(frame: ThreadFrame): number {
  const work = frame.slices.reduce((sum, slice) => sum + slice.duration, 0)
  return Math.min(frame.duration, Math.max(work, frame.blocking + FREEZE_BUDGET_MS))
}

export function freezeAround(issue: Issue, frames: ThreadFrame[]): ThreadFrame | undefined {
  const longest = freezeOf([issue], frames)?.longest
  const isLongEnough = longest && (issue.unit !== 'ms' || busyMs(longest) >= issue.value)
  return isLongEnough ? longest : undefined
}

export function freezeOf(
  issues: Issue[],
  frames: ThreadFrame[],
): { last: ThreadFrame; longest: ThreadFrame } | undefined {
  const fingerprints = new Set(issues.map((issue) => issue.fingerprint))
  const frozen = frames.filter((frame) => frame.blocking > 0 && frame.causes.some((cause) => fingerprints.has(cause)))
  const longest = longestOf(frozen)
  if (!longest) return undefined

  const lastStart = Math.max(...frozen.map((frame) => frame.start))
  return { last: longestOf(frozen.filter((frame) => lastStart - frame.start <= SAME_GO_MS))!, longest }
}

const longestOf = (frames: ThreadFrame[]): ThreadFrame | undefined =>
  [...frames].sort((left, right) => busyMs(right) - busyMs(left))[0]

function costOf(fixes: Fix[], hasProvedFix: boolean, frames: ThreadFrame[]): MomentCost | undefined {
  const issues = fixes.flatMap((fix) => fix.issues)
  const slowest = issues
    .filter((issue) => issue.kind === 'slow-interaction')
    .sort((left, right) => right.value - left.value)[0]
  if (slowest) {
    const { value, threshold, severity } = slowest
    return { verb: 'took', ms: value, budget: threshold.needsImprovement, severity }
  }

  const freeze = freezeOf(issues, frames)
  if (!freeze) return undefined
  const longestMs = busyMs(freeze.longest)
  const ms = hasProvedFix ? busyMs(freeze.last) : longestMs
  return {
    verb: 'froze',
    ms,
    budget: FREEZE_BUDGET_MS,
    severity: ms >= FREEZE_POOR_MS ? 'poor' : 'needs-improvement',
    was: longestMs > ms ? longestMs : undefined,
  }
}
