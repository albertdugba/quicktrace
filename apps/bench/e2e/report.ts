import { writeFileSync } from 'node:fs'
import type { QtIssue, RsEvent, Run } from './bench.spec'
import type { BenchCase } from './cases'
import { interactions, metrics } from './raw'

type Case = BenchCase & { lines: number[] }
interface Loc {
  file: string
  line: number
}

/** Every {file, line} anywhere in an issue: source, call site, stack, scripts, profile, element. */
function locations(value: unknown, out: Loc[] = [], depth = 0): Loc[] {
  if (!value || typeof value !== 'object' || depth > 6) return out

  const record = value as Record<string, unknown>

  if (typeof record.file === 'string' && typeof record.line === 'number')
    out.push({ file: record.file, line: record.line })
  for (const child of Object.values(record)) locations(child, out, depth + 1)

  return out
}

/** Component names an issue mentions: `<Name>` in text, and component fields anywhere. */
function componentNames(value: unknown, out = new Set<string>(), depth = 0): Set<string> {
  if (typeof value === 'string') for (const match of value.matchAll(/<([A-Z][\w.]*)>/g)) out.add(match[1]!)
  if (!value || typeof value !== 'object' || depth > 6) return out

  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (key === 'component' && typeof child === 'string') out.add(child.replace(/[<>]/g, ''))
    componentNames(child, out, depth + 1)
  }

  return out
}

const sameFile = (left: string, right: string) => left.endsWith(right) || right.endsWith(left)

export interface Score {
  found: boolean
  component: boolean
  line: boolean
  best?: string
  where?: string
  noise: number
}

export function scoreQt(benchCase: Case, issues: QtIssue[]): Score {
  const isMount = (item: QtIssue) =>
    ['initial', 'mount'].includes(String((item.details as Record<string, unknown> | undefined)?.cause))
  const matching = issues.filter(
    (item) => benchCase.kinds.includes(item.kind) && !(benchCase.updateOnly && isMount(item)),
  )
  const hitLine = (item: QtIssue) =>
    locations(item).some(
      (location) =>
        sameFile(location.file, benchCase.file) &&
        benchCase.lines.some((right) => Math.abs(right - location.line) <= 1),
    ) ||
    (!!benchCase.resource && String(item.resourceURL ?? item.title).includes(benchCase.resource))
  const hitsComponent = (item: QtIssue) => benchCase.components.some((name) => componentNames(item).has(name))
  const best = matching.find(hitLine) ?? matching.find(hitsComponent) ?? matching[0]
  const where =
    best &&
    (locations(best).find(
      (location) =>
        sameFile(location.file, benchCase.file) &&
        benchCase.lines.some((right) => Math.abs(right - location.line) <= 1),
    ) ??
      locations(best).find((location) => sameFile(location.file, benchCase.file)) ??
      locations(best)[0])
  const related = (item: QtIssue) =>
    benchCase.kinds.includes(item.kind) ||
    locations(item).some((location) => sameFile(location.file, benchCase.file)) ||
    hitsComponent(item)

  return {
    found: matching.length > 0,
    component: benchCase.components.length ? matching.some(hitsComponent) : matching.length > 0,
    line: matching.some(hitLine),
    best: best?.title,
    where: formatIssueLocation(where, best?.resourceURL),
    noise: issues.filter((item) => !related(item)).length,
  }
}

/** react-scan's own grading: interactions under 200ms and dropped frames under 50ms are shown green ("low"). */
export const rsFlagged = (event: RsEvent) => event.latency >= (event.kind === 'interaction' ? 200 : 50)

export function scoreRs(benchCase: Case, reactScan: { events: RsEvent[] } | undefined): Score {
  const events = (reactScan?.events ?? []).filter(rsFlagged)
  const names = new Set(events.flatMap((event) => [...event.path, ...event.top.slice(0, 3).map((frame) => frame.name)]))
  const best = events.sort((left, right) => right.latency - left.latency)[0]

  return {
    found: events.length > 0,
    component: benchCase.components.some((name) => names.has(name)),
    // react-scan reports component names only; it has no file or line attribution.
    line: false,
    best:
      best &&
      `${best.kind === 'interaction' ? 'Slow interaction' : 'Dropped frames'} ${Math.round(best.latency)}ms` +
        (best.path.length ? ` on ${best.path.at(-1) ?? ''}` : ''),
    where: best?.top.length
      ? best.top
          .slice(0, 3)
          .map((frame) => frame.name)
          .join(', ')
      : undefined,
    noise: 0,
  }
}

const mark = (right: boolean) => (right ? '✅' : '❌')
const median = (values: number[]) => {
  const sorted = [...values].sort((left, right) => left - right)
  return sorted.length ? sorted[Math.floor(sorted.length / 2)]! : 0
}
function formatIssueLocation(where: Loc | undefined, resourceURL: unknown): string | undefined {
  if (where) return `${where.file}:${where.line}`
  if (resourceURL) return String(resourceURL).split('/').pop()
  return undefined
}

function fmt(value: number, unit: string) {
  if (unit === 'B') return `${(value / 1024).toFixed(0)} KB`
  if (unit === '') return value.toFixed(3)
  if (unit === '×') return `${value.toFixed(1)}×`

  return `${Math.round(value)} ${unit}`
}

export function writeReport(runs: Run[], cases: Case[], path: string) {
  const get = (tool: string, id: string, fixed = false) =>
    runs.find((run) => run.tool === tool && run.caseId === id && run.fixed === fixed)
  const lines: string[] = []

  lines.push('# Quicktrace bench results', '')
  lines.push(
    `Generated ${new Date().toISOString()} · Chromium (Playwright, new headless) · React 19 dev build, StrictMode · real mouse and keyboard input`,
    '',
  )

  // 1. Detection
  lines.push('## 1. Planted bugs: found, component, exact line', '')
  lines.push(
    '| Bug | Kind | Quicktrace found | component | line | react-scan found | component | line |',
    '|---|---|:-:|:-:|:-:|:-:|:-:|:-:|',
  )
  const totals = { qt: [0, 0, 0], rs: [0, 0, 0] }
  const details: string[] = []

  for (const benchCase of cases) {
    const quicktraceScore = scoreQt(benchCase, get('quicktrace', benchCase.id)?.qt?.issues ?? [])
    const reactScanScore = scoreRs(benchCase, get('reactscan', benchCase.id)?.rs)
    addScore(totals.qt, [quicktraceScore.found, quicktraceScore.component, quicktraceScore.line])
    addScore(totals.rs, [reactScanScore.found, reactScanScore.component, reactScanScore.line])
    lines.push(
      `| ${benchCase.title} | ${benchCase.kinds[0]} | ${mark(quicktraceScore.found)} | ${mark(quicktraceScore.component)} | ${mark(quicktraceScore.line)} | ${mark(reactScanScore.found)} | ${mark(reactScanScore.component)} | ${mark(reactScanScore.line)} |`,
    )
    details.push(
      `- **${benchCase.title}** (answer: ${benchCase.components.map((name) => `<${name}>`).join(' / ') || '—'}, \`${benchCase.file}:${benchCase.lines.join(',')}\`${benchCase.resource ? `, ${benchCase.resource}` : ''})`,
      `  - Quicktrace: ${quicktraceScore.best ? `“${quicktraceScore.best}” → ${quicktraceScore.where ?? 'no location'}` : 'nothing'}${quicktraceScore.noise ? ` (+${quicktraceScore.noise} unrelated)` : ''}`,
      `  - react-scan: ${reactScanScore.best ? `${reactScanScore.best}; top renders: ${reactScanScore.where ?? '—'}` : 'nothing'}`,
    )
  }
  const caseCount = cases.length

  lines.push(
    `| **Total (of ${caseCount})** | | **${totals.qt[0]}** | **${totals.qt[1]}** | **${totals.qt[2]}** | **${totals.rs[0]}** | **${totals.rs[1]}** | **${totals.rs[2]}** |`,
    '',
  )
  lines.push(
    '“Line” means the tool pointed at a line marked `@bug` (±1): the line to change, or the declaration of the function that contains it (CPU sampling resolves to functions, not lines), or for the layout shift the inserted element. Issues about the first render do not count for bugs that live in updates. For network issues, naming the resource counts. react-scan never reports source locations, so its line column is ❌ by design, not by failure.',
    '',
  )
  lines.push('### What each tool said', '', ...details, '')

  // 2. Control
  const ctlQ = get('quicktrace', 'clean')?.qt?.issues ?? []
  const ctlAll = get('reactscan', 'clean')?.rs?.events ?? []
  const ctlR = ctlAll.filter(rsFlagged)

  lines.push('## 2. Control page (no bugs): false positives', '')
  lines.push(
    `- Quicktrace: **${ctlQ.length}** issue(s)${ctlQ.length ? `: ${ctlQ.map((item) => `“${item.title}”`).join(', ')}` : ''}`,
  )
  lines.push(
    `- react-scan: **${ctlR.length}** notification(s)${ctlR.length ? `: ${ctlR.map((event) => `${event.kind} ${Math.round(event.latency)}ms`).join(', ')}` : ''} graded above “low” (${ctlAll.length} shown in total, all green)`,
    '',
  )

  // 3. Fix and re-measure
  lines.push(
    '## 3. Fix and re-measure',
    '',
    'Browser numbers recorded with no tool loaded, before and after applying the known fix; then whether Quicktrace still reports the bug.',
    '',
  )
  lines.push('| Bug | Metric | Before | After | Quicktrace after fix |', '|---|---|--:|--:|---|')
  for (const benchCase of cases) {
    const before = get('none', benchCase.id),
      after = get('none', benchCase.id, true),
      qtFixed = get('quicktrace', benchCase.id, true)
    if (!before || !after) continue
    // For bugs in updates, first-render costs at page load are real but are a different problem.
    const atLoad = (item: QtIssue) =>
      ['initial', 'mount'].includes(String((item.details as Record<string, unknown>)?.cause)) ||
      Number((item.at as { start?: number } | undefined)?.start ?? 1e9) < 1000
    const fixedIssues = (qtFixed?.qt?.issues ?? []).filter((item) => benchCase.kinds.includes(item.kind))
    const still = fixedIssues.filter((item) => !(benchCase.updateOnly && atLoad(item)))
    const load = fixedIssues.filter((item) => benchCase.updateOnly && atLoad(item))
    const verdict = still.length ? `still reports: ${still.map((item) => `“${item.title}”`).join(', ')}` : 'quiet ✅'
    lines.push(
      `| ${benchCase.title} | ${benchCase.metric.name} | ${fmt(benchCase.metric.read(before.raw), benchCase.metric.unit)} | ${fmt(benchCase.metric.read(after.raw), benchCase.metric.unit)} | ${verdict}${load.length ? `<br><sub>separately flags page-load cost: ${load.map((item) => `“${item.title}”`).join(', ')}</sub>` : ''} |`,
    )
  }
  lines.push('')

  // 4. Overhead
  lines.push(
    '## 4. Overhead',
    '',
    'Median of repeated runs of the same workload. Interaction cases: worst interaction latency; ticker: main-thread blocking over 3.5s.',
    '',
  )
  lines.push('| Workload | No tool | Quicktrace | react-scan |', '|---|--:|--:|--:|')
  for (const id of ['checkout', 'search', 'dashboard', 'reflow', 'ticker']) {
    const benchCase = cases.find((candidate) => candidate.id === id)!
    const medianFor = (tool: string) =>
      median(
        runs
          .filter((run) => run.caseId === `overhead:${id}` && run.tool === tool)
          .map((run) => benchCase.metric.read(run.raw)),
      )
    const base = medianFor('none')
    const cell = (tool: string) => {
      const value = medianFor(tool)
      const delta = base ? ((value - base) / base) * 100 : 0
      return `${Math.round(value)} ms (${delta >= 0 ? '+' : ''}${delta.toFixed(0)}%)`
    }
    lines.push(`| ${benchCase.title} | ${Math.round(base)} ms | ${cell('quicktrace')} | ${cell('reactscan')} |`)
  }
  lines.push('')

  // 5. Accuracy
  lines.push(
    '## 5. Accuracy against the browser',
    '',
    'Quicktrace’s page metrics compared with the browser’s own entries, recorded by an independent observer in the same run.',
    '',
  )
  lines.push('| Run | Metric | Browser | Quicktrace |', '|---|---|--:|--:|')
  for (const benchCase of cases) {
    const run = get('quicktrace', benchCase.id)
    const route = run?.qt?.route
    if (!run || !route) continue
    const ints = interactions(run.raw)
    if (ints.length)
      lines.push(
        `| ${benchCase.id} | INP (worst of ${ints.length}) | ${Math.round(ints[0]!)} ms | ${Math.round(route.inp)} ms |`,
      )
    if (benchCase.id === 'news')
      lines.push(`| ${benchCase.id} | CLS | ${metrics.cls(run.raw).toFixed(3)} | ${route.cls.toFixed(3)} |`)
    if (benchCase.id === 'landing')
      lines.push(
        `| ${benchCase.id} | LCP | ${Math.round(metrics.lcp(run.raw))} ms | ${Math.round(route.lcp ?? 0)} ms |`,
      )
  }
  lines.push('')
  writeFileSync(path, lines.join('\n'))
}

function addScore(totals: number[], hits: boolean[]) {
  hits.forEach((hit, index) => {
    totals[index]! += Number(hit)
  })
}
