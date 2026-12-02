import { EXPLAIN, type Issue, primaryLocation } from '@quicktrace/core'
import { shortFile } from '../actions'

/** The name a row leads with: the function, component or file the issue is about. */
export function treeName(i: Issue): string {
  const fn =
    i.callSite?.functionName || i.profile?.find((p) => !p.library && p.functionName !== '(anonymous)')?.functionName
  const comp = i.renders?.find((r) => r.isTrigger)?.component ?? i.element?.component ?? i.component
  switch (i.kind) {
    case 'slow-interaction':
      return i.element
        ? `${i.details.event ?? 'click'} ${unquote(i.element.label.replace(/^<[^>]+>\s*/, ''))}`
        : String(i.details.event ?? 'interaction')
    case 'slow-render':
    case 'layout-shift':
      return comp ? `<${comp}>` : EXPLAIN[i.kind].label
    case 'forced-reflow':
    case 'long-frame':
      // `<Board>` for a component, `Board.arrange()` for a method, `crunch()` for a function.
      return fn
        ? /^[A-Z][\w$]*$/.test(fn)
          ? `<${fn}>`
          : `${fn}()`
        : (i.scripts?.find((x) => x.library)?.library ?? i.element?.label ?? 'script')
    case 'slow-lcp':
      return i.element?.label ?? 'largest paint'
    default:
      return fileName(i.resourceURL ?? '')
  }
}

const KIND_ORDER: Issue['kind'][] = [
  'slow-interaction',
  'long-frame',
  'slow-render',
  'forced-reflow',
  'layout-shift',
  'slow-lcp',
  'render-blocking',
  'heavy-resource',
  'oversized-image',
]

export type GroupBy = 'fixes' | 'kind' | 'component'

export const GROUP_KEY = 'quicktrace:groupBy'

export interface Bucket {
  key: string
  label: string
  /** File the component lives in, shown quietly next to it. */
  sub?: string
  kind?: Issue['kind']
  rows: Array<{ issue: Issue; more: number }>
}

/** The app component an issue belongs to, however it was attributed. */
function ownerOf(i: Issue): string | undefined {
  const fn = i.callSite?.functionName
  return (
    i.renders?.find((r) => r.isTrigger)?.component ??
    i.element?.component ??
    i.component ??
    (fn && /^[A-Z]/.test(fn) ? fn : undefined)
  )
}

const weight = (rows: Bucket['rows']) =>
  rows.reduce((s, r) => s + (r.issue.severity === 'poor' ? 1000 : 1) * (1 + r.more), 0)

export function buckets(rows: Bucket['rows'], by: GroupBy): Bucket[] {
  if (by === 'kind') {
    return KIND_ORDER.filter((k) => rows.some((r) => r.issue.kind === k)).map((k) => ({
      key: k,
      kind: k,
      label: EXPLAIN[k].label,
      rows: rows.filter((r) => r.issue.kind === k),
    }))
  }
  // By component: your components, each with everything wrong in it. Network and
  // page-level issues without an owner go last.
  const map = new Map<string, Bucket>()
  for (const r of rows) {
    const comp = ownerOf(r.issue)
    const loc = primaryLocation(r.issue)
    const key = comp ? `c:${comp}` : loc ? `f:${loc.file}` : 'page'
    const b = map.get(key) ?? {
      key,
      label: comp ? `<${comp}>` : loc ? shortFile(loc.file) : 'Page and network',
      sub: comp && loc ? shortFile(loc.file) : undefined,
      rows: [],
    }
    b.rows.push(r)
    map.set(key, b)
  }
  return [...map.values()].sort(
    (a, b) => Number(a.key === 'page') - Number(b.key === 'page') || weight(b.rows) - weight(a.rows),
  )
}

/** A short, scannable name for the list. The full title lives in the detail view. */
export function shortTitle(i: Issue): string {
  const fn =
    i.callSite?.functionName || i.profile?.find((p) => !p.library && p.functionName !== '(anonymous)')?.functionName
  const comp = i.renders?.find((r) => r.isTrigger)?.component ?? i.element?.component ?? i.component
  switch (i.kind) {
    case 'slow-interaction':
      return `Slow ${i.details.event ?? 'interaction'}${i.element ? ` · ${unquote(i.element.label)}` : ''}`
    case 'slow-render':
      return comp ? `Slow render · <${comp}>` : 'Slow render'
    case 'forced-reflow':
      return fn ? `Forced reflow · ${fn}()` : 'Forced reflow'
    case 'long-frame':
      return fn ? `Long task · ${fn}()` : 'Long task'
    case 'layout-shift':
      return comp ? `Layout shift · <${comp}>` : 'Layout shift'
    case 'slow-lcp':
      return 'Slow largest paint'
    case 'heavy-resource':
      return `Heavy ${i.details.type ?? 'file'} · ${fileName(i.resourceURL ?? '')}`
    case 'oversized-image':
      return `Oversized image · ${fileName(i.resourceURL ?? '')}`
    case 'render-blocking':
      return `Render-blocking ${i.details.type ?? 'file'} · ${fileName(i.resourceURL ?? '')}`
  }
}

/** The component the "Where" location belongs to: the call site's when it is one, else the element's. */
export function whereComponent(i: Issue): string | undefined {
  const fn = i.callSite?.functionName
  if (fn && /^[A-Z]/.test(fn)) return fn
  return i.element?.component ?? i.component
}

export function whereOf(i: Issue): string {
  const loc = primaryLocation(i)
  if (loc) return `${shortFile(loc.file)}:${loc.line}`
  return i.resourceURL ?? i.element?.selector ?? EXPLAIN[i.kind].label
}

/** Same kind of problem at the same place = one row, showing the worst occurrence. */
export function group(issues: Issue[]): Array<{ issue: Issue; more: number }> {
  const groups = new Map<string, Issue[]>()
  for (const i of issues) {
    const key = `${i.kind}|${i.page}|${whereOf(i)}`
    groups.set(key, [...(groups.get(key) ?? []), i])
  }
  const worst = (list: Issue[]) =>
    [...list].sort((a, b) => Number(b.severity === 'poor') - Number(a.severity === 'poor') || b.value - a.value)[0]!
  return [...groups.values()]
    .map((list) => ({ issue: worst(list), more: list.length - 1 }))
    .sort(
      (a, b) =>
        Number(b.issue.severity === 'poor') - Number(a.issue.severity === 'poor') ||
        b.issue.lastSeen - a.issue.lastSeen,
    )
}

export const fileName = (url: string) => url.split('?')[0]!.split('/').pop() || url

const unquote = (label: string) => label.replace(/^\w+\s+"(.*)"$/, '$1')

/** The row arrow keys move to, clamped to the list. */
export function nextSelection(
  visible: Issue[],
  selectedId: string | undefined,
  key: 'ArrowDown' | 'ArrowUp',
): Issue | undefined {
  const at = visible.findIndex((issue) => issue.id === selectedId)
  const step = key === 'ArrowDown' ? 1 : -1
  return visible[Math.max(0, Math.min(visible.length - 1, at + step))]
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/** "3 fixes · 5 issues" in the fixes view, "5 issues" otherwise. */
export function countLabel(view: GroupBy, fixCount: number, issueCount: number): string {
  const issues = plural(issueCount, 'issue', 'issues')
  return view === 'fixes' ? `${plural(fixCount, 'fix', 'fixes')} · ${issues}` : issues
}

/** Poor and needs-improvement counts in a bucket, repeats included. */
export function severityCounts(rows: Bucket['rows']): { poor: number; warn: number } {
  const total = rows.reduce((sum, row) => sum + 1 + row.more, 0)
  const poor = rows.filter((row) => row.issue.severity === 'poor').reduce((sum, row) => sum + 1 + row.more, 0)
  return { poor, warn: total - poor }
}

/** The budget sits at 40% of the gauge; 2.5× the budget fills it. */
export function gaugeFill(value: number, budget: number): { fill: number; over: boolean } {
  const ratio = value / Math.max(budget, Number.EPSILON)
  return { fill: Math.min(1, 0.4 * ratio), over: ratio >= 2.5 }
}
