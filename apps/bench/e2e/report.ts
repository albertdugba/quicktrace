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
function locations(x: unknown, out: Loc[] = [], depth = 0): Loc[] {
  if (!x || typeof x !== 'object' || depth > 6) return out
  const o = x as Record<string, unknown>
  if (typeof o.file === 'string' && typeof o.line === 'number') out.push({ file: o.file, line: o.line })
  for (const v of Object.values(o)) locations(v, out, depth + 1)
  return out
}

/** Component names an issue mentions: `<Name>` in text, and component fields anywhere. */
function componentNames(x: unknown, out = new Set<string>(), depth = 0): Set<string> {
  if (typeof x === 'string') for (const m of x.matchAll(/<([A-Z][\w.]*)>/g)) out.add(m[1]!)
  if (!x || typeof x !== 'object' || depth > 6) return out
  for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
    if (k === 'component' && typeof v === 'string') out.add(v.replace(/[<>]/g, ''))
    componentNames(v, out, depth + 1)
  }
  return out
}

const sameFile = (a: string, b: string) => a.endsWith(b) || b.endsWith(a)

export interface Score {
  found: boolean
  component: boolean
  line: boolean
  best?: string
  where?: string
  noise: number
}

export function scoreQt(c: Case, issues: QtIssue[]): Score {
  const isMount = (i: QtIssue) =>
    ['initial', 'mount'].includes(String((i.details as Record<string, unknown> | undefined)?.cause))
  const matching = issues.filter((i) => c.kinds.includes(i.kind) && !(c.updateOnly && isMount(i)))
  const hitLine = (i: QtIssue) =>
    locations(i).some((l) => sameFile(l.file, c.file) && c.lines.some((b) => Math.abs(b - l.line) <= 1)) ||
    (!!c.resource && String(i.resourceURL ?? i.title).includes(c.resource))
  const hitComp = (i: QtIssue) => c.components.some((n) => componentNames(i).has(n))
  const best = matching.find(hitLine) ?? matching.find(hitComp) ?? matching[0]
  const where =
    best &&
    (locations(best).find((l) => sameFile(l.file, c.file) && c.lines.some((b) => Math.abs(b - l.line) <= 1)) ??
      locations(best).find((l) => sameFile(l.file, c.file)) ??
      locations(best)[0])
  const related = (i: QtIssue) =>
    c.kinds.includes(i.kind) || locations(i).some((l) => sameFile(l.file, c.file)) || hitComp(i)
  return {
    found: matching.length > 0,
    component: c.components.length ? matching.some(hitComp) : matching.length > 0,
    line: matching.some(hitLine),
    best: best?.title,
    where: where
      ? `${where.file}:${where.line}`
      : best?.resourceURL
        ? String(best.resourceURL).split('/').pop()
        : undefined,
    noise: issues.filter((i) => !related(i)).length,
  }
}

/** react-scan's own grading: interactions under 200ms and dropped frames under 50ms are shown green ("low"). */
export const rsFlagged = (e: RsEvent) => e.latency >= (e.kind === 'interaction' ? 200 : 50)

export function scoreRs(c: Case, rs: { events: RsEvent[] } | undefined): Score {
  const events = (rs?.events ?? []).filter(rsFlagged)
  const names = new Set(events.flatMap((e) => [...e.path, ...e.top.slice(0, 3).map((t) => t.name)]))
  const best = events.sort((a, b) => b.latency - a.latency)[0]
  return {
    found: events.length > 0,
    component: c.components.some((n) => names.has(n)),
    // react-scan reports component names only; it has no file or line attribution.
    line: false,
    best:
      best &&
      `${best.kind === 'interaction' ? 'Slow interaction' : 'Dropped frames'} ${Math.round(best.latency)}ms` +
        (best.path.length ? ` on ${best.path.at(-1) ?? ''}` : ''),
    where: best?.top.length
      ? best.top
          .slice(0, 3)
          .map((t) => t.name)
          .join(', ')
      : undefined,
    noise: 0,
  }
}

const mark = (b: boolean) => (b ? '✅' : '❌')
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)]! : 0
}
const fmt = (n: number, unit: string) =>
  unit === 'B'
    ? `${(n / 1024).toFixed(0)} KB`
    : unit === ''
      ? n.toFixed(3)
      : unit === '×'
        ? `${n.toFixed(1)}×`
        : `${Math.round(n)} ${unit}`

export function writeReport(runs: Run[], cases: Case[], path: string) {
  const get = (tool: string, id: string, fixed = false) =>
    runs.find((r) => r.tool === tool && r.caseId === id && r.fixed === fixed)
  const L: string[] = []
  L.push('# Quicktrace bench results', '')
  L.push(
    `Generated ${new Date().toISOString()} · Chromium (Playwright, new headless) · React 19 dev build, StrictMode · real mouse and keyboard input`,
    '',
  )

  // 1. Detection
  L.push('## 1. Planted bugs: found, component, exact line', '')
  L.push(
    '| Bug | Kind | Quicktrace found | component | line | react-scan found | component | line |',
    '|---|---|:-:|:-:|:-:|:-:|:-:|:-:|',
  )
  const totals = { qt: [0, 0, 0], rs: [0, 0, 0] }
  const details: string[] = []
  for (const c of cases) {
    const q = scoreQt(c, get('quicktrace', c.id)?.qt?.issues ?? [])
    const r = scoreRs(c, get('reactscan', c.id)?.rs)
    addScore(totals.qt, [q.found, q.component, q.line])
    addScore(totals.rs, [r.found, r.component, r.line])
    L.push(
      `| ${c.title} | ${c.kinds[0]} | ${mark(q.found)} | ${mark(q.component)} | ${mark(q.line)} | ${mark(r.found)} | ${mark(r.component)} | ${mark(r.line)} |`,
    )
    details.push(
      `- **${c.title}** (answer: ${c.components.map((n) => `<${n}>`).join(' / ') || '—'}, \`${c.file}:${c.lines.join(',')}\`${c.resource ? `, ${c.resource}` : ''})`,
      `  - Quicktrace: ${q.best ? `“${q.best}” → ${q.where ?? 'no location'}` : 'nothing'}${q.noise ? ` (+${q.noise} unrelated)` : ''}`,
      `  - react-scan: ${r.best ? `${r.best}; top renders: ${r.where ?? '—'}` : 'nothing'}`,
    )
  }
  const n = cases.length
  L.push(
    `| **Total (of ${n})** | | **${totals.qt[0]}** | **${totals.qt[1]}** | **${totals.qt[2]}** | **${totals.rs[0]}** | **${totals.rs[1]}** | **${totals.rs[2]}** |`,
    '',
  )
  L.push(
    '“Line” means the tool pointed at a line marked `@bug` (±1): the line to change, or the declaration of the function that contains it (CPU sampling resolves to functions, not lines), or for the layout shift the inserted element. Issues about the first render do not count for bugs that live in updates. For network issues, naming the resource counts. react-scan never reports source locations, so its line column is ❌ by design, not by failure.',
    '',
  )
  L.push('### What each tool said', '', ...details, '')

  // 2. Control
  const ctlQ = get('quicktrace', 'clean')?.qt?.issues ?? []
  const ctlAll = get('reactscan', 'clean')?.rs?.events ?? []
  const ctlR = ctlAll.filter(rsFlagged)
  L.push('## 2. Control page (no bugs): false positives', '')
  L.push(
    `- Quicktrace: **${ctlQ.length}** issue(s)${ctlQ.length ? `: ${ctlQ.map((i) => `“${i.title}”`).join(', ')}` : ''}`,
  )
  L.push(
    `- react-scan: **${ctlR.length}** notification(s)${ctlR.length ? `: ${ctlR.map((e) => `${e.kind} ${Math.round(e.latency)}ms`).join(', ')}` : ''} graded above “low” (${ctlAll.length} shown in total, all green)`,
    '',
  )

  // 3. Fix and re-measure
  L.push(
    '## 3. Fix and re-measure',
    '',
    'Browser numbers recorded with no tool loaded, before and after applying the known fix; then whether Quicktrace still reports the bug.',
    '',
  )
  L.push('| Bug | Metric | Before | After | Quicktrace after fix |', '|---|---|--:|--:|---|')
  for (const c of cases) {
    const before = get('none', c.id),
      after = get('none', c.id, true),
      qtFixed = get('quicktrace', c.id, true)
    if (!before || !after) continue
    // For bugs in updates, first-render costs at page load are real but are a different problem.
    const atLoad = (i: QtIssue) =>
      ['initial', 'mount'].includes(String((i.details as Record<string, unknown>)?.cause)) ||
      Number((i.at as { start?: number } | undefined)?.start ?? 1e9) < 1000
    const fixedIssues = (qtFixed?.qt?.issues ?? []).filter((i) => c.kinds.includes(i.kind))
    const still = fixedIssues.filter((i) => !(c.updateOnly && atLoad(i)))
    const load = fixedIssues.filter((i) => c.updateOnly && atLoad(i))
    const verdict = still.length ? `still reports: ${still.map((i) => `“${i.title}”`).join(', ')}` : 'quiet ✅'
    L.push(
      `| ${c.title} | ${c.metric.name} | ${fmt(c.metric.read(before.raw), c.metric.unit)} | ${fmt(c.metric.read(after.raw), c.metric.unit)} | ${verdict}${load.length ? `<br><sub>separately flags page-load cost: ${load.map((i) => `“${i.title}”`).join(', ')}</sub>` : ''} |`,
    )
  }
  L.push('')

  // 4. Overhead
  L.push(
    '## 4. Overhead',
    '',
    'Median of repeated runs of the same workload. Interaction cases: worst interaction latency; ticker: main-thread blocking over 3.5s.',
    '',
  )
  L.push('| Workload | No tool | Quicktrace | react-scan |', '|---|--:|--:|--:|')
  for (const id of ['checkout', 'search', 'dashboard', 'reflow', 'ticker']) {
    const c = cases.find((x) => x.id === id)!
    const val = (tool: string) =>
      median(runs.filter((r) => r.caseId === `overhead:${id}` && r.tool === tool).map((r) => c.metric.read(r.raw)))
    const base = val('none')
    const cell = (tool: string) => {
      const v = val(tool)
      const d = base ? ((v - base) / base) * 100 : 0
      return `${Math.round(v)} ms (${d >= 0 ? '+' : ''}${d.toFixed(0)}%)`
    }
    L.push(`| ${c.title} | ${Math.round(base)} ms | ${cell('quicktrace')} | ${cell('reactscan')} |`)
  }
  L.push('')

  // 5. Accuracy
  L.push(
    '## 5. Accuracy against the browser',
    '',
    'Quicktrace’s page metrics compared with the browser’s own entries, recorded by an independent observer in the same run.',
    '',
  )
  L.push('| Run | Metric | Browser | Quicktrace |', '|---|---|--:|--:|')
  for (const c of cases) {
    const r = get('quicktrace', c.id)
    const route = r?.qt?.route
    if (!r || !route) continue
    const ints = interactions(r.raw)
    if (ints.length)
      L.push(`| ${c.id} | INP (worst of ${ints.length}) | ${Math.round(ints[0]!)} ms | ${Math.round(route.inp)} ms |`)
    if (c.id === 'news') L.push(`| ${c.id} | CLS | ${metrics.cls(r.raw).toFixed(3)} | ${route.cls.toFixed(3)} |`)
    if (c.id === 'landing')
      L.push(`| ${c.id} | LCP | ${Math.round(metrics.lcp(r.raw))} ms | ${Math.round(route.lcp ?? 0)} ms |`)
  }
  L.push('')
  writeFileSync(path, L.join('\n'))
}

function addScore(totals: number[], hits: boolean[]) {
  hits.forEach((hit, index) => {
    totals[index]! += Number(hit)
  })
}
