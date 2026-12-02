/** @jsxImportSource preact */
import {
  describeConditions,
  diagnose,
  docsFor,
  EXPLAIN,
  formatIssueForAI,
  formatValue,
  buildFixes,
  type Fix,
  METRIC_DOCS,
  primaryLocation,
  type Capabilities,
  type Issue,
  type MetricDoc,
  type RouteStats,
  type SourceLocation,
  type VitalsSnapshot,
  type ElementReport,
  type ElementWatch,
} from '@quicktrace/core'
import type { ComponentChildren } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { copyText, openInEditor, shortFile } from './actions'
import type { Corner } from './App'
import { DocRow, MetricTip } from './Docs'
import { Icon, IssueIcon } from './icons'
import { Mascot } from './Mascot'
import { Mini } from './Mini'
import { Story } from './Story'
import { KIND_COLOR } from './theme'
import { useFloating } from './floating'
import { useTip } from './Tooltip'

/** 'current' follows the page you're on; 'all' shows every page; otherwise a route. */
export type Scope = string

interface PanelProps {
  issues: Issue[]
  routes: RouteStats[]
  currentRoute: string
  scope: Scope
  vitals: VitalsSnapshot
  capabilities: Capabilities
  selected: Issue | null
  closing: boolean
  corner: Corner
  live: boolean
  onScope: (scope: Scope) => void
  onSelect: (issue: Issue | null) => void
  onHover: (issue: Issue | null) => void
  onReveal: (issue: Issue) => void
  onIgnore: (issue: Issue) => void
  onClear: () => void
  onClose: () => void
  onCorner: (corner: Corner) => void
  onLive: (live: boolean) => void
  inspecting: boolean
  onInspect: () => void
  focusEl: Element | null
  onFocusClear: () => void
  onFocusElement: (el: Element) => void
  watchElement: (el: Element) => ElementWatch
}

export function resolveScope(scope: Scope, current: string): string {
  return scope === 'current' ? current : scope
}

const SPLIT_AT = 560
const LIST_KEY = 'quicktrace:split'

/** Tracks the panel's own width: wide panels show list and inspector side by side. */
function useWidth(ref: { current: HTMLElement | null }): number {
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(e!.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return w
}

/** Plain text, or /regex/ like React DevTools' search box. */
function matcher(query: string): (text: string) => boolean {
  const q = query.trim()
  if (!q) return () => true
  const re = /^\/(.+)\/([a-z]*)$/.exec(q)
  if (re) {
    try {
      const r = new RegExp(re[1]!, re[2]!.includes('i') ? re[2] : `${re[2]}i`)
      return (t) => r.test(t)
    } catch {
      /* fall through to text */
    }
  }
  const lower = q.toLowerCase()
  return (t) => t.toLowerCase().includes(lower)
}

export function Panel(props: PanelProps) {
  const { selected } = props
  const ref = useRef<HTMLElement>(null)
  const width = useWidth(ref)
  const wide = width >= SPLIT_AT
  const [query, setQuery] = useState('')
  const [listW, setListW] = useState(() => Number(localStorage.getItem(LIST_KEY)) || 0)
  const route = resolveScope(props.scope, props.currentRoute)

  const match = matcher(query)
  const scoped = (route === 'all' ? props.issues : props.issues.filter((i) => i.page === route)).filter((i) =>
    match(`${shortTitle(i)} ${treeName(i)} ${whereOf(i)} ${i.title} ${EXPLAIN[i.kind].label}`),
  )
  const list = Math.min(Math.max(listW || width * 0.42, 220), Math.max(220, width - 300))

  return (
    <section ref={ref} class={`qt-panel surface ${wide ? 'split' : 'stack'}${props.closing ? ' closing' : ''}`} role="dialog" aria-label="Quicktrace">
      <Toolbar {...props} route={route} query={query} onQuery={setQuery} />
      <div class="qt-panes">
        {(wide || !(selected || props.focusEl)) && (
          <div class="qt-pane list" style={wide ? { width: `${list}px` } : undefined}>
            <Tree {...props} issues={scoped} route={route} filtered={query.trim() !== ''} />
          </div>
        )}
        {wide && (
          <Divider
            onDrag={(dx, done) => {
              const next = Math.round(list + dx)
              setListW(next)
              if (done) localStorage.setItem(LIST_KEY, String(next))
            }}
          />
        )}
        {(wide || selected || props.focusEl) && (
          <div class="qt-pane inspector">
            {selected ? (
              <Inspector key={selected.id} {...props} issue={selected} back={!wide} />
            ) : props.focusEl ? (
              <ElementView {...props} el={props.focusEl} back={!wide} />
            ) : (
              <Nothing count={scoped.length} />
            )}
          </div>
        )}
      </div>
      <StatusBar route={route} routes={props.routes} vitals={props.vitals} caps={props.capabilities} />
    </section>
  )
}

/** The vertical splitter between list and inspector. */
function Divider({ onDrag }: { onDrag: (dx: number, done: boolean) => void }) {
  const start = useRef<number | null>(null)
  return (
    <div
      class="qt-divider"
      role="separator"
      aria-orientation="vertical"
      onPointerDown={(e) => {
        start.current = e.clientX
        try {
          ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
        } catch {
          /* synthetic pointer */
        }
      }}
      onPointerMove={(e) => {
        if (start.current === null) return
        onDrag(e.clientX - start.current, false)
        start.current = e.clientX
      }}
      onPointerUp={(e) => {
        if (start.current === null) return
        onDrag(e.clientX - start.current, true)
        start.current = null
      }}
    />
  )
}

/* ───────────────────────── Toolbar ───────────────────────── */

function Toolbar(props: PanelProps & { route: string; query: string; onQuery: (q: string) => void }) {
  return (
    <header class="qt-toolbar">
      <button
        class="tb-btn"
        aria-pressed={props.inspecting}
        aria-label="Select an element on the page to inspect it"
        data-tip="Select an element  ⌥⇧C"
        onClick={props.onInspect}
      >
        <Icon.select />
      </button>
      <span class="tb-sep" />
      <RoutePicker {...props} route={props.route} />
      <span class="tb-sep" />
      <label class="tb-search">
        <Icon.search />
        <input
          type="search"
          placeholder="Filter (text or /regex/)"
          value={props.query}
          onInput={(e) => props.onQuery((e.target as HTMLInputElement).value)}
          spellcheck={false}
        />
      </label>
      <button
        class="tb-btn"
        data-tip="Clear all issues"
        aria-label="Clear all issues"
        disabled={props.issues.length === 0}
        onClick={() => {
          props.onSelect(null)
          props.onClear()
        }}
      >
        <Icon.eraser />
      </button>
      <MoreMenu {...props} />
      <button class="tb-btn" onClick={props.onClose} aria-label="Close">
        <Icon.close />
      </button>
    </header>
  )
}

/* ───────────────────────── Tree ───────────────────────── */

/** The name a row leads with: the function, component or file the issue is about. */
function treeName(i: Issue): string {
  const fn = i.callSite?.functionName || i.profile?.find((p) => !p.library && p.functionName !== '(anonymous)')?.functionName
  const comp = i.renders?.find((r) => r.isTrigger)?.component ?? i.element?.component ?? i.component
  switch (i.kind) {
    case 'slow-interaction':
      return i.element ? `${i.details.event ?? 'click'} ${unquote(i.element.label.replace(/^<[^>]+>\s*/, ''))}` : String(i.details.event ?? 'interaction')
    case 'slow-render':
    case 'layout-shift':
      return comp ? `<${comp}>` : EXPLAIN[i.kind].label
    case 'forced-reflow':
    case 'long-frame':
      // `<Board>` for a component, `Board.arrange()` for a method, `crunch()` for a function.
      return fn ? (/^[A-Z][\w$]*$/.test(fn) ? `<${fn}>` : `${fn}()`) : (i.scripts?.find((x) => x.library)?.library ?? i.element?.label ?? 'script')
    case 'slow-lcp':
      return i.element?.label ?? 'largest paint'
    default:
      return fileName(i.resourceURL ?? '')
  }
}

const KIND_ORDER: Issue['kind'][] = ['slow-interaction', 'long-frame', 'slow-render', 'forced-reflow', 'layout-shift', 'slow-lcp', 'render-blocking', 'heavy-resource', 'oversized-image']
type GroupBy = 'fixes' | 'kind' | 'component'
const GROUP_KEY = 'quicktrace:groupBy'

interface Bucket {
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
  return i.renders?.find((r) => r.isTrigger)?.component ?? i.element?.component ?? i.component ?? (fn && /^[A-Z]/.test(fn) ? fn : undefined)
}

const weight = (rows: Bucket['rows']) => rows.reduce((s, r) => s + (r.issue.severity === 'poor' ? 1000 : 1) * (1 + r.more), 0)

function buckets(rows: Bucket['rows'], by: GroupBy): Bucket[] {
  if (by === 'kind') {
    return KIND_ORDER.filter((k) => rows.some((r) => r.issue.kind === k)).map((k) => ({ key: k, kind: k, label: EXPLAIN[k].label, rows: rows.filter((r) => r.issue.kind === k) }))
  }
  // By component: your components, each with everything wrong in it. Network and
  // page-level issues without an owner go last.
  const map = new Map<string, Bucket>()
  for (const r of rows) {
    const comp = ownerOf(r.issue)
    const loc = primaryLocation(r.issue)
    const key = comp ? `c:${comp}` : loc ? `f:${loc.file}` : 'page'
    const b = map.get(key) ?? { key, label: comp ? `<${comp}>` : loc ? shortFile(loc.file) : 'Page and network', sub: comp && loc ? shortFile(loc.file) : undefined, rows: [] }
    b.rows.push(r)
    map.set(key, b)
  }
  return [...map.values()].sort((a, b) => Number(a.key === 'page') - Number(b.key === 'page') || weight(b.rows) - weight(a.rows))
}

function Tree(props: PanelProps & { route: string; filtered: boolean }) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [by, setBy] = useState<GroupBy>(() => (localStorage.getItem(GROUP_KEY) as GroupBy) || 'fixes')
  const rows = group(props.issues)
  if (rows.length === 0) return props.filtered ? <div class="qt-none">No issues match.</div> : <Empty route={props.route} />

  const fixes = by === 'fixes' ? buildFixes(props.issues) : []
  const list = by === 'fixes' ? [] : buckets(rows, by)
  const visible = by === 'fixes' ? fixes.map((f) => f.primary) : list.flatMap((b) => (collapsed.has(b.key) ? [] : b.rows.map((r) => r.issue)))
  const total = rows.reduce((s, r) => s + 1 + r.more, 0)

  // Arrow keys move the selection, like a DevTools tree.
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const at = visible.findIndex((i) => i.id === props.selected?.id)
    const next = visible[Math.max(0, Math.min(visible.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))]
    if (next) props.onSelect(next)
  }
  const pick = (next: GroupBy) => {
    setBy(next)
    setCollapsed(new Set())
    localStorage.setItem(GROUP_KEY, next)
  }

  return (
    <>
      <div class="qt-treehead">
        <span class="num">
          {by === 'fixes' ? `${fixes.length} ${fixes.length === 1 ? 'fix' : 'fixes'} · ${total} ${total === 1 ? 'issue' : 'issues'}` : `${total} ${total === 1 ? 'issue' : 'issues'}`}
        </span>
        <span class="spacer" />
        <div class="qt-seg" role="radiogroup" aria-label="Show issues as">
          <button role="radio" aria-checked={by === 'fixes'} onClick={() => pick('fixes')}>
            Fixes
          </button>
          <button role="radio" aria-checked={by === 'kind'} onClick={() => pick('kind')}>
            Kind
          </button>
          <button role="radio" aria-checked={by === 'component'} onClick={() => pick('component')}>
            Component
          </button>
        </div>
      </div>
      {by === 'fixes' ? (
        <FixList {...props} fixes={fixes} onKey={onKey} />
      ) : (
      <div class="qt-tree" role="tree" tabIndex={0} onKeyDown={onKey} onMouseLeave={() => props.onHover(null)}>
        {list.map((b) => {
          const open = !collapsed.has(b.key)
          const poor = b.rows.filter((r) => r.issue.severity === 'poor').reduce((s, r) => s + 1 + r.more, 0)
          const warn = b.rows.reduce((s, r) => s + 1 + r.more, 0) - poor
          const worst = b.rows[0]!.issue
          const comp = b.label.startsWith('<')
          return (
            <div role="group" class={`qt-bucket${open ? ' open' : ''}`}>
              <button
                class="qt-group"
                aria-expanded={open}
                onClick={() => {
                  const next = new Set(collapsed)
                  open ? next.add(b.key) : next.delete(b.key)
                  setCollapsed(next)
                }}
              >
                <span class={`caret${open ? ' open' : ''}`}>
                  <Icon.caret />
                </span>
                {b.kind ? (
                  <span class="tile" style={{ '--k': KIND_COLOR[b.kind] }}>
                    <IssueIcon issue={worst} />
                  </span>
                ) : (
                  <span class={`tile ${comp ? 'comp' : b.key === 'page' ? 'net' : 'file'}`}>{comp ? <Icon.component /> : b.key === 'page' ? <Icon.globe /> : <Icon.file />}</span>
                )}
                <span class={`glabel${comp ? ' mono comp' : ''}`}>{b.label}</span>
                {b.sub && open && <span class="gsub mono">{b.sub}</span>}
                {!open && (
                  <span class="gpeek">
                    {by === 'kind' ? treeName(worst) : shortTitle(worst)} · {formatValue(worst.value, worst.unit)}
                  </span>
                )}
                <span class="pips num" aria-label={`${poor} poor, ${warn} need improvement`}>
                  {poor > 0 && (
                    <span class="pip poor">
                      <i />
                      {poor}
                    </span>
                  )}
                  {warn > 0 && (
                    <span class="pip needs-improvement">
                      <i />
                      {warn}
                    </span>
                  )}
                </span>
              </button>
              {open && b.rows.map(({ issue, more }) => <TreeRow issue={issue} more={more} showPage={props.route === 'all'} mode={by} {...props} />)}
            </div>
          )
        })}
      </div>
      )}
    </>
  )
}

/** Value against budget at a glance: the tick is the budget, the fill is the measurement. */
function Gauge({ issue }: { issue: Issue }) {
  const budget = issue.threshold.needsImprovement
  const ratio = issue.value / Math.max(budget, Number.EPSILON)
  // The budget sits at 40%; 2.5× the budget fills the gauge.
  const fill = Math.min(1, 0.4 * ratio)
  return (
    <span class={`gauge ${issue.severity}${ratio >= 2.5 ? ' over' : ''}`} aria-hidden="true">
      <span class="fill" style={{ width: `${fill * 100}%` }} />
      <span class="tick" />
    </span>
  )
}

function TreeRow({ issue, more, showPage, mode, selected, onSelect, onHover }: PanelProps & { issue: Issue; more: number; showPage: boolean; mode: GroupBy }) {
  const name = mode === 'kind' ? treeName(issue) : shortTitle(issue).replace(/ · <[^>]+>$/, '')
  const isComp = name.startsWith('<')
  const budget = formatValue(issue.threshold.needsImprovement, issue.unit)
  return (
    <button
      class={`qt-node sev-${issue.severity}${selected?.id === issue.id ? ' selected' : ''}`}
      role="treeitem"
      aria-selected={selected?.id === issue.id}
      onClick={() => onSelect(issue)}
      onMouseEnter={() => onHover(issue)}
      title={`${issue.title} · ${formatValue(issue.value, issue.unit)} (budget ${budget})`}
    >
      <span class={`name${isComp ? ' comp' : ''}`}>
        {mode === 'component' && (
          <span class="kicon" style={{ '--k': KIND_COLOR[issue.kind] }}>
            <IssueIcon issue={issue} />
          </span>
        )}
        {isComp ? (
          <>
            <span class="angle">&lt;</span>
            {name.slice(1, -1)}
            <span class="angle">&gt;</span>
          </>
        ) : (
          name
        )}
        {more > 0 && <span class="key"> ×{more + 1}</span>}
      </span>
      <span class="where mono">
        {mode === 'kind' ? whereOf(issue) : (primaryLocation(issue) ? `:${primaryLocation(issue)!.line}` : '')}
        {showPage && ` ${issue.page}`}
      </span>
      <Gauge issue={issue} />
      <span class="val num">
        <Value issue={issue} />
      </span>
    </button>
  )
}

/* ───────────────────────── Fixes ───────────────────────── */

/** The default list: what to do, most worth doing first, each with a tiny picture of the problem. */
function FixList(props: PanelProps & { fixes: Fix[]; onKey: (e: KeyboardEvent) => void }) {
  const { fixes } = props
  const first = fixes.filter((f) => f.severity === 'poor')
  const later = fixes.filter((f) => f.severity !== 'poor')
  const top = fixes[0]
  return (
    <div class="qt-tree qt-fixes" role="listbox" tabIndex={0} onKeyDown={props.onKey} onMouseLeave={() => props.onHover(null)}>
      {top && (
        <div class="qt-fixhead">
          <div class="big">
            {fixes.length} {fixes.length === 1 ? 'fix' : 'fixes'} would speed up {props.scope === 'all' ? 'this app' : 'this page'}
          </div>
          <div class="sub">
            Biggest win: <b>{top.payoff.value}</b>
            {top.payoff.per ? ` ${top.payoff.per}` : ''}
          </div>
        </div>
      )}
      {first.length > 0 && <FixSection {...props} title="Fix first" fixes={first} />}
      {later.length > 0 && <FixSection {...props} title="Worth a look" fixes={later} />}
    </div>
  )
}

function FixSection(props: PanelProps & { title: string; fixes: Fix[] }) {
  return (
    <>
      <div class="qt-fixsect">
        <span>{props.title}</span>
        <span class="num">{props.fixes.length}</span>
      </div>
      {props.fixes.map((fix) => (
        <FixRow fix={fix} {...props} />
      ))}
    </>
  )
}

function FixRow({ fix, selected, onSelect, onHover, scope }: PanelProps & { fix: Fix }) {
  const on = !!selected && fix.issues.some((i) => i.id === selected.id)
  const where = fix.where ? `${shortFile(fix.where.file)}:${fix.where.line}` : fix.primary.resourceURL ? fileName(fix.primary.resourceURL) : undefined
  return (
    <button
      class={`qt-fix ${fix.severity}${on ? ' selected' : ''}`}
      role="option"
      aria-selected={on}
      onClick={() => onSelect(fix.primary)}
      onMouseEnter={() => onHover(fix.primary)}
      title={fix.primary.title}
    >
      <span class="mini">
        <Mini issue={fix.primary} />
      </span>
      <span class="tx">
        <span class="t" dangerouslySetInnerHTML={{ __html: inlineCode(fix.action) }} />
        <span class="s">
          {where && <span class="mono">{where}</span>}
          {where && ' · '}
          {fix.why}
          {scope === 'all' && ` · ${fix.primary.page}`}
        </span>
      </span>
      <span class="pay">
        <b class="num">{fix.payoff.estimate ? '≈' : ''}{fix.payoff.value}</b>
        {fix.payoff.per && <i>{fix.payoff.per}</i>}
        {fix.issues.length > 1 && <span class="merged">fixes {fix.issues.length} issues</span>}
      </span>
    </button>
  )
}

function Empty({ route }: { route: string }) {
  return (
    <div class="qt-empty">
      <Mascot mood="idle" light="good" size={56} />
      <div class="t">All clear{route === 'all' ? '' : ` on ${route}`}</div>
      <p>Keep using the page. Anything slow will show up here.</p>
    </div>
  )
}

function Nothing({ count }: { count: number }) {
  return <div class="qt-nothing">{count ? 'Select an issue to inspect it.' : 'Nothing to inspect yet.'}</div>
}

/* ───────────────────────── Status bar ───────────────────────── */

function StatusBar({ route, routes, vitals, caps }: { route: string; routes: RouteStats[]; vitals: VitalsSnapshot; caps: Capabilities }) {
  const list = route === 'all' ? routes : routes.filter((r) => r.route === route)
  const inp = Math.max(0, ...list.map((r) => r.inp))
  const cls = Math.max(0, ...list.map((r) => r.cls))
  const lcp = list.find((r) => r.lcp !== undefined)?.lcp ?? (route === 'all' ? vitals.lcp?.value : undefined)
  const ms = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(2)}s` : `${Math.round(v)}ms`)
  return (
    <footer class="qt-status">
      <Vital doc={METRIC_DOCS.inp} value={inp || undefined} text={inp ? ms(inp) : '—'} ni={200} poor={500} />
      {caps.browser.layoutShift ? (
        <Vital doc={METRIC_DOCS.cls} value={cls} text={cls.toFixed(2)} ni={0.1} poor={0.25} />
      ) : (
        <Vital doc={METRIC_DOCS.cls} value={undefined} text="N/A" ni={0.1} poor={0.25} />
      )}
      <Vital doc={METRIC_DOCS.lcp} value={lcp} text={lcp ? ms(lcp) : '—'} ni={2500} poor={4000} />
      <span class="spacer" />
      <ConditionsBadge caps={caps} />
    </footer>
  )
}

/* ───────────────────────── Inspector ───────────────────────── */

function Inspector(props: PanelProps & { issue: Issue; back: boolean }) {
  const { issue } = props
  const ex = EXPLAIN[issue.kind]
  const loc = primaryLocation(issue)
  const findings = diagnose(issue)
  const [copied, setCopied] = useState(false)
  const name = treeName(issue)

  async function copy() {
    await copyText(formatIssueForAI(issue, props.capabilities))
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  const budget = issue.threshold.needsImprovement
  const ratio = issue.value / Math.max(budget, Number.EPSILON)
  const over = ratio >= 1.95 ? `${Math.round(ratio)}× over` : `${Math.max(1, Math.round((ratio - 1) * 100))}% over`
  const scale = Math.max(issue.threshold.poor * 1.4, issue.value * 1.05)
  const at = (v: number) => `${Math.min(100, (v / scale) * 100)}%`
  const stats = Object.entries(issue.details).filter(([k]) => !['inputDelay', 'processing', 'presentationDelay', 'event', 'invoker'].includes(k))
  const raw = stats.length + (issue.stack?.length ?? 0) + (issue.profile?.length ?? 0) + (issue.renders?.length ?? 0)

  return (
    <div class="qt-inspector">
      <header class="qt-ihead">
        {props.back && (
          <button class="tb-btn" onClick={() => props.onSelect(null)} aria-label="Back to the list">
            <Icon.back />
          </button>
        )}
        <span class="ikind" style={{ '--k': KIND_COLOR[issue.kind] }}>
          <IssueIcon issue={issue} />
          {ex.label}
        </span>
        <span class="spacer" />
        <button class="tb-btn" data-tip="Show on page" aria-label="Show on page" onClick={() => props.onReveal(issue)}>
          <Icon.eye />
        </button>
        {loc && (
          <button class="tb-btn" data-tip="Open in editor" aria-label="Open in editor" onClick={() => openInEditor(loc)}>
            <Icon.code />
          </button>
        )}
        <button class="tb-btn" data-tip="Ignore" aria-label="Ignore this issue" onClick={() => props.onIgnore(issue)}>
          <Icon.eyeOff />
        </button>
        <button class={`tb-copy${copied ? ' done' : ''}`} onClick={copy} data-tip="Copy a prompt for Claude or Codex">
          {copied ? <Icon.check /> : <Icon.copy />}
          {copied ? 'Copied' : 'Copy prompt'}
        </button>
      </header>

      <div class="qt-scroll">
        <div class="qt-hero">
          <h3>{issue.title}</h3>
          <div class="qt-measure">
            <span class="big">
              <Value issue={issue} />
            </span>
            <span class={`over ${issue.severity}`}>{over}</span>
            <span class="budget">the {formatValue(budget, issue.unit)} budget</span>
          </div>
          <div class="qt-meter">
            <span class={`fill ${issue.severity}`} style={{ width: at(issue.value) }} />
            <span class="tick" style={{ left: at(budget) }} />
          </div>
          <div class="qt-meta">
            {name.startsWith('<') ? <span class="comp">{name}</span> : <span>{name}</span>}
            <span>on {issue.page}</span>
            {issue.count > 1 && <span>seen {issue.count}×</span>}
          </div>
        </div>

        <AlsoFixes {...props} issue={issue} />

        <Story issue={issue} />

        {findings.length > 0 && (
          <Section title="What we found">
            <ul class="qt-findings">
              {findings.map((f) =>
                typeof f === 'string' ? (
                  <li dangerouslySetInnerHTML={{ __html: inlineCode(f) }} />
                ) : (
                  <li>
                    <span dangerouslySetInnerHTML={{ __html: inlineCode(f.text) }} />
                    <ul class="qt-finding-items">
                      {f.items.map((item) => (
                        <li dangerouslySetInnerHTML={{ __html: inlineCode(item) }} />
                      ))}
                    </ul>
                  </li>
                ),
              )}
            </ul>
          </Section>
        )}

        {(loc || issue.resourceURL || issue.element) && (
          <Section title="Where">
            {loc ? (
              <div class="qt-where">
                {whereComponent(issue) && <span class="comp">&lt;{whereComponent(issue)}&gt;</span>}
                <SourceLink loc={loc} />
              </div>
            ) : (
              <div class="qt-where mono">{issue.resourceURL ?? issue.element?.selector}</div>
            )}
            {loc?.snippet && <CodeBlock loc={loc} />}
          </Section>
        )}

        <Section title="How to fix">
          <div class="qt-advice">
            <p>{ex.why}</p>
            <ul>
              {ex.fixes.map((f) => (
                <li dangerouslySetInnerHTML={{ __html: inlineCode(f) }} />
              ))}
            </ul>
          </div>
        </Section>

        {raw > 0 && (
          <details class="qt-raw">
            <summary>
              <Icon.chevronRight />
              Raw data
              <span class="meta">for digging deeper</span>
            </summary>
            {stats.length > 0 && (
              <div class="raw-block">
                <h5>Measurements</h5>
                <KeyValues rows={stats.map(([k, v]) => [camel(k), formatDetail(k, v)])} />
              </div>
            )}
            {issue.stack && issue.stack.length > 1 && (
              <div class="raw-block">
                <h5>Call stack</h5>
                {issue.stack.slice(0, 6).map((f) => (
                  <NodeRow name={f.functionName || '(anonymous)'} lib={f.library} loc={f.source} />
                ))}
              </div>
            )}
            {issue.profile && issue.profile.length > 0 && (
              <div class="raw-block">
                <h5>Hottest functions</h5>
                {issue.profile.map((f) => (
                  <NodeRow name={f.functionName} lib={f.library} loc={f.source} value={`${f.totalMs}ms`} share={f.totalMs / Math.max(1, issue.profile![0]!.totalMs)} />
                ))}
              </div>
            )}
            {issue.renders && issue.renders.length > 0 && (
              <div class="raw-block">
                <h5>Components rendered</h5>
                {issue.renders.map((r) => (
                  <NodeRow
                    name={`<${r.component}>`}
                    count={r.count}
                    tag={r.isTrigger ? 'cause' : undefined}
                    note={r.reasons.join(', ')}
                    loc={r.source}
                    value={`${r.selfMs}ms`}
                    share={r.selfMs / Math.max(0.1, ...issue.renders!.map((x) => x.selfMs))}
                  />
                ))}
              </div>
            )}
          </details>
        )}

        <Section title="Learn more">
          <div class="qt-docs">
            {docsFor(issue.kind, String(issue.details.type ?? '')).map((doc) => (
              <DocRow doc={doc} />
            ))}
          </div>
        </Section>
      </div>
    </div>
  )
}

/** When one fix resolves several issues, say so and link them. */
function AlsoFixes(props: PanelProps & { issue: Issue }) {
  const fix = buildFixes(props.issues).find((f) => f.issues.some((i) => i.id === props.issue.id))
  if (!fix || fix.issues.length < 2) return null
  const others = fix.issues.filter((i) => i.id !== props.issue.id)
  return (
    <section class="qt-section qt-also">
      <h4>
        One fix, {fix.issues.length} issues: <span dangerouslySetInnerHTML={{ __html: inlineCode(fix.action) }} />
      </h4>
      {others.map((i) => (
        <button class="qt-elissue" onClick={() => props.onSelect(i)}>
          <span class="kicon" style={{ '--k': KIND_COLOR[i.kind] }}>
            <IssueIcon issue={i} />
          </span>
          <span class="t">{i.title}</span>
          <span class="v num">
            <span class={`dot ${i.severity}`} />
            {formatValue(i.value, i.unit)}
          </span>
        </button>
      ))}
    </section>
  )
}

function Section({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <section class="qt-section">
      <h4>{title}</h4>
      {children}
    </section>
  )
}

/** `key: value` rows, coloured like props in React DevTools. */
function KeyValues({ rows }: { rows: Array<[string, ComponentChildren]> }) {
  return (
    <div class="qt-kv mono">
      {rows.map(([k, v]) => (
        <div>
          <span class="k">{k}</span>
          <span class="colon">:</span>
          <span class="v">{v}</span>
        </div>
      ))}
    </div>
  )
}

/** One row in a list of functions or components, like "rendered by" in React DevTools. */
function NodeRow(p: { name: string; lib?: string; loc?: SourceLocation; value?: string; share?: number; count?: number; tag?: string; note?: string }) {
  const comp = p.name.startsWith('<')
  return (
    <div class="qt-nrow">
      <span class={`n mono${comp ? ' comp' : ''}${p.lib ? ' lib' : ''}`}>
        {p.name}
        {p.count !== undefined && p.count > 1 && <span class="key"> ×{p.count.toLocaleString()}</span>}
        {p.tag && <span class="tag">{p.tag}</span>}
      </span>
      {p.value && <span class="nv num">{p.value}</span>}
      <span class="nloc mono">
        {p.note && <span class="note">{p.note}</span>}
        {p.loc ? <SourceLink loc={p.loc} /> : p.lib ? <span class="note">{p.lib}</span> : null}
      </span>
      {p.share !== undefined && (
        <span class="nbar">
          <span style={{ width: `${Math.max(2, Math.min(100, p.share * 100))}%` }} />
        </span>
      )}
    </div>
  )
}

const camel = (key: string) => key.replace(/^./, (c) => c.toLowerCase())


/* ───────────────────────── Element view ───────────────────────── */

/** The element picked in inspect mode, measured live while it's selected. */
function ElementView(props: PanelProps & { el: Element; back: boolean }) {
  const { el } = props
  const watch = useMemo(() => props.watchElement(el), [el])
  const [report, setReport] = useState<ElementReport>(() => watch.report())
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    const t = setInterval(() => setReport(watch.report()), 400)
    return () => {
      clearInterval(t)
      watch.stop()
    }
  }, [watch])

  const r = report
  const name = r.component ? `<${r.component}>` : r.label
  const elapsed = Math.max(0, Math.round((performance.now() - r.since) / 1000))
  const budget = props.issues[0]?.kind === 'slow-interaction' ? props.issues[0].threshold.needsImprovement : 200
  const interactionSev = r.interactions.worst >= 500 ? 'poor' : r.interactions.worst >= budget ? 'needs-improvement' : 'good'

  async function copy() {
    await copyText(formatElementForAI(r))
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div class="qt-inspector qt-element">
      <header class="qt-ihead">
        {props.back && (
          <button class="tb-btn" onClick={props.onFocusClear} aria-label="Back to the list">
            <Icon.back />
          </button>
        )}
        <span class="ikind" style={{ '--k': 'var(--accent)' }}>
          <Icon.select />
          Element
        </span>
        <span class="spacer" />
        <button class="tb-btn" data-tip="Show on page" aria-label="Show on page" onClick={() => el.scrollIntoView({ block: 'center', behavior: 'smooth' })}>
          <Icon.eye />
        </button>
        {r.source && (
          <button class="tb-btn" data-tip="Open in editor" aria-label="Open in editor" onClick={() => openInEditor(r.source!)}>
            <Icon.code />
          </button>
        )}
        <button class="tb-btn" data-tip="Stop measuring" aria-label="Stop measuring this element" onClick={props.onFocusClear}>
          <Icon.close />
        </button>
        <button class={`tb-copy${copied ? ' done' : ''}`} onClick={copy} data-tip="Copy what was measured, for Claude or Codex">
          {copied ? <Icon.check /> : <Icon.copy />}
          {copied ? 'Copied' : 'Copy prompt'}
        </button>
      </header>

      <div class="qt-scroll">
        <div class="qt-hero">
          <h3 class={r.component ? 'comp' : ''}>{name}</h3>
          <div class="qt-meta">
            <span class="mono">{r.selector}</span>
            <span>
              {r.width}×{r.height}
            </span>
            {r.source && <SourceLink loc={r.source} />}
          </div>
          <Breadcrumb el={el} onPick={props.onFocusElement} />
          <div class={`qt-live${r.connected ? '' : ' gone'}`}>
            <i />
            {r.connected ? `Measuring live · ${elapsed}s. Use the element to see its numbers.` : 'This element left the page. Showing what was measured.'}
          </div>
        </div>

        <Section title="Interactions">
          {r.interactions.count ? (
            <>
              <div class="qt-stat">
                <span class={`big num v-${interactionSev}`}>{formatValue(r.interactions.worst, 'ms')}</span>
                <span class="label">
                  worst of {r.interactions.count} · {r.interactions.overBudget} over the {budget}ms budget
                </span>
              </div>
              {r.interactions.latest.map((i) => (
                <NodeRow name={i.name} value={`${Math.round(i.duration)}ms`} share={Math.min(1, i.duration / (budget * 2.5))} />
              ))}
            </>
          ) : (
            <p class="qt-hint">Click, type or scroll inside it: each interaction's latency shows up here.</p>
          )}
          {r.interactions.earlier.count > 0 && (
            <p class="qt-hint">
              Before you selected it: {r.interactions.earlier.count} interaction{r.interactions.earlier.count > 1 ? 's' : ''}, worst {formatValue(r.interactions.earlier.worst, 'ms')}.
            </p>
          )}
        </Section>

        <Section title="Renders inside it">
          {!r.renders.supported ? (
            <p class="qt-hint">Render data needs a framework adapter, like the React one.</p>
          ) : r.renders.count ? (
            <>
              <div class="qt-stat">
                <span class="big num">{r.renders.count.toLocaleString()}</span>
                <span class="label">
                  component renders in {r.renders.commits} update{r.renders.commits === 1 ? '' : 's'} · {formatValue(r.renders.ms, 'ms')} of render time
                </span>
              </div>
              {r.renders.components.map((c) => (
                <NodeRow
                  name={`<${c.component}>`}
                  count={c.count}
                  tag={c.isTrigger ? 'cause' : undefined}
                  note={c.reasons.join(', ')}
                  loc={c.source}
                  value={`${c.selfMs}ms`}
                  share={c.selfMs / Math.max(0.1, ...r.renders.components.map((x) => x.selfMs))}
                />
              ))}
            </>
          ) : (
            <p class="qt-hint">Nothing inside it has re-rendered since you selected it.</p>
          )}
        </Section>

        <Section title="Layout">
          <KeyValues
            rows={[
              ['domNodes', r.nodes.toLocaleString()],
              ['depth', String(r.depth)],
              ['size', `${r.width}×${r.height}`],
              ['layoutShifts', r.shifts.count ? `${r.shifts.count} (score ${r.shifts.score})` : 'none'],
            ]}
          />
        </Section>

        <Section title={r.issues.length ? `Issues here (${r.issues.length})` : 'Issues here'}>
          {r.issues.length ? (
            r.issues.map((issue) => (
              <button class="qt-elissue" onClick={() => props.onSelect(issue)}>
                <span class="kicon" style={{ '--k': KIND_COLOR[issue.kind] }}>
                  <IssueIcon issue={issue} />
                </span>
                <span class="t">{issue.title}</span>
                <span class="v num">
                  <span class={`dot ${issue.severity}`} />
                  {formatValue(issue.value, issue.unit)}
                </span>
              </button>
            ))
          ) : (
            <p class="qt-hint">No issues recorded on this element or inside it.</p>
          )}
        </Section>
      </div>
    </div>
  )
}

/**
 * The element's parents, closest last, like React DevTools' owner path. A click
 * widens the measurement; component boundaries are marked so you can jump to
 * the root of the component that renders this.
 */
function Breadcrumb({ el, onPick }: { el: Element; onPick: (el: Element) => void }) {
  const chain: Element[] = []
  for (let n: Element | null = el; n && n !== document.body && chain.length < 6; n = n.parentElement) chain.unshift(n)
  const compOf = (n: Element) => n.getAttribute('data-qt-comp') ?? undefined
  const label = (n: Element) => {
    const cls = typeof n.className === 'string' ? n.className.trim().split(/\s+/)[0] : ''
    return n.tagName.toLowerCase() + (cls ? `.${cls}` : '')
  }
  return (
    <nav class="qt-crumbs" aria-label="Select a parent element">
      {chain.map((n, i) => {
        const comp = compOf(n)
        const root = comp && comp !== compOf(n.parentElement ?? n) // first element a component renders
        return (
          <>
            {i > 0 && <span class="sep">›</span>}
            <button class={`crumb${n === el ? ' on' : ''}`} onClick={() => onPick(n)} disabled={n === el} title={root ? `Root of <${comp}>` : undefined}>
              {root && <span class="comp">&lt;{comp}&gt;</span>}
              <span class="mono">{label(n)}</span>
            </button>
          </>
        )
      })}
    </nav>
  )
}

/** The element report as a prompt: what was measured, where it lives. */
function formatElementForAI(r: ElementReport): string {
  const lines = [
    `## Performance of ${r.component ? `\`<${r.component}>\`` : `\`${r.label}\``} (measured by Quicktrace)`,
    '',
    `- **Element:** \`${r.selector}\`, ${r.width}×${r.height}, ${r.nodes.toLocaleString()} DOM nodes, depth ${r.depth}`,
    r.source ? `- **Source:** \`${r.source.file}:${r.source.line}\`` : '',
    `- **Interactions while measured:** ${r.interactions.count ? `${r.interactions.count}, worst ${Math.round(r.interactions.worst)}ms, ${r.interactions.overBudget} over budget` : 'none'}`,
    `- **Renders inside it:** ${r.renders.count ? `${r.renders.count} in ${r.renders.commits} updates, ${r.renders.ms}ms total` : 'none'}`,
    ...r.renders.components.slice(0, 6).map((c) => `  - \`<${c.component}>\` ×${c.count}, ${c.selfMs}ms (${c.reasons.join(', ') || 'no reason recorded'})${c.source ? `, \`${c.source.file}:${c.source.line}\`` : ''}`),
    `- **Layout shifts:** ${r.shifts.count ? `${r.shifts.count}, score ${r.shifts.score}` : 'none'}`,
    `- **Issues:** ${r.issues.length ? r.issues.map((i) => `${i.title} (${formatValue(i.value, i.unit)})`).join('; ') : 'none'}`,
    '',
    '### Task',
    'Review this component for performance: reduce unnecessary renders and slow interactions shown above without changing behaviour. Explain what you changed and why.',
  ]
  return lines.filter((l) => l !== '').join('\n')
}

/* ───────────────────────── Shared bits ───────────────────────── */


/** Splits "412ms" into ["412", "ms"] so the unit can be set quieter than the number. */
function split(value: number, unit: Issue['unit']): [string, string] {
  const text = formatValue(value, unit)
  const m = /^([\d.,]+)(.*)$/.exec(text)
  return m ? [m[1]!, m[2]!] : [text, '']
}

function Value({ issue }: { issue: Pick<Issue, 'value' | 'unit'> }) {
  const [num, unit] = split(issue.value, issue.unit)
  return (
    <span class="num">
      {num}
      <span class="unit">{unit}</span>
    </span>
  )
}

const fileName = (url: string) => url.split('?')[0]!.split('/').pop() || url
const unquote = (label: string) => label.replace(/^\w+\s+"(.*)"$/, '$1')

/** A short, scannable name for the list. The full title lives in the detail view. */
export function shortTitle(i: Issue): string {
  const fn = i.callSite?.functionName || i.profile?.find((p) => !p.library && p.functionName !== '(anonymous)')?.functionName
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
function whereComponent(i: Issue): string | undefined {
  const fn = i.callSite?.functionName
  if (fn && /^[A-Z]/.test(fn)) return fn
  return i.element?.component ?? i.component
}

function whereOf(i: Issue): string {
  const loc = primaryLocation(i)
  if (loc) return `${shortFile(loc.file)}:${loc.line}`
  return i.resourceURL ?? i.element?.selector ?? EXPLAIN[i.kind].label
}

/** Same kind of problem at the same place = one row, showing the worst occurrence. */
function group(issues: Issue[]): Array<{ issue: Issue; more: number }> {
  const groups = new Map<string, Issue[]>()
  for (const i of issues) {
    const key = `${i.kind}|${i.page}|${whereOf(i)}`
    groups.set(key, [...(groups.get(key) ?? []), i])
  }
  const worst = (list: Issue[]) =>
    [...list].sort((a, b) => Number(b.severity === 'poor') - Number(a.severity === 'poor') || b.value - a.value)[0]!
  return [...groups.values()]
    .map((list) => ({ issue: worst(list), more: list.length - 1 }))
    .sort((a, b) => Number(b.issue.severity === 'poor') - Number(a.issue.severity === 'poor') || b.issue.lastSeen - a.issue.lastSeen)
}

/** Closes when clicking anywhere else, inside the overlay or on the page. */
function usePopover() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: Event) => {
      if (ref.current && !e.composedPath().includes(ref.current)) setOpen(false)
    }
    const root = ref.current?.getRootNode() as ShadowRoot | undefined
    root?.addEventListener('pointerdown', onDown)
    document.addEventListener('pointerdown', onDown)
    return () => {
      root?.removeEventListener('pointerdown', onDown)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])
  return { open, setOpen, ref }
}

function RoutePicker(props: PanelProps & { route: string }) {
  const { open, setOpen, ref } = usePopover()
  const count = (r: string) => props.issues.filter((i) => i.page === r)
  const pick = (scope: Scope) => {
    props.onScope(scope)
    setOpen(false)
  }
  const item = (scope: Scope, label: ComponentChildren, list: Issue[], note?: string) => {
    const poor = list.filter((i) => i.severity === 'poor').length
    return (
      <button role="menuitemradio" aria-checked={props.scope === scope} onClick={() => pick(scope)}>
        <span class="tick">{props.scope === scope && <Icon.check2 />}</span>
        <span class="label">{label}</span>
        {note && <span class="note">{note}</span>}
        <span class="counts num">
          {poor > 0 && (
            <span>
              <span class="dot poor" />
              {poor}
            </span>
          )}
          {list.length - poor > 0 && (
            <span>
              <span class="dot needs-improvement" />
              {list.length - poor}
            </span>
          )}
          {list.length === 0 && <span class="muted">—</span>}
        </span>
      </button>
    )
  }
  const [btn, setBtn] = useState<HTMLButtonElement | null>(null)
  const [menu, setMenu] = useState<HTMLDivElement | null>(null)
  useFloating(open ? btn : null, menu, { placement: 'bottom-start', gap: 6, fitHeight: true, maxHeight: 360 })
  return (
    <div class="qt-anchor" ref={ref}>
      <button ref={setBtn} class="qt-routebtn" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}>
        <span class="path mono">{props.route === 'all' ? 'All pages' : props.route}</span>
        <Icon.chevronDown />
      </button>
      {open && (
        <div ref={setMenu} class="qt-menu surface" role="menu">
          {item('current', 'Current page', count(props.currentRoute))}
          {item('all', 'All pages', props.issues)}
          {props.routes.length > 0 && <div class="qt-menu-label">Pages visited</div>}
          {props.routes.map((r) =>
            item(r.route, <span class="mono">{r.route}</span>, count(r.route), r.route === props.currentRoute ? 'here' : undefined),
          )}
        </div>
      )}
    </div>
  )
}

const CORNERS: Corner[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right']

function MoreMenu(props: PanelProps) {
  const { open, setOpen, ref } = usePopover()
  const [btn, setBtn] = useState<HTMLButtonElement | null>(null)
  const [menu, setMenu] = useState<HTMLDivElement | null>(null)
  useFloating(open ? btn : null, menu, { placement: 'bottom-end', gap: 6, fitHeight: true, maxHeight: 420 })
  return (
    <div class="qt-anchor" ref={ref}>
      <button ref={setBtn} class="btn-icon" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label="More">
        <Icon.more />
      </button>
      {open && (
        <div ref={setMenu} class="qt-menu surface" role="menu">
          <button onClick={() => props.onLive(!props.live)} role="menuitemcheckbox" aria-checked={props.live}>
            <span class="tick">{props.live && <Icon.check2 />}</span>
            <span class="label">Flash issues on the page</span>
          </button>
          <button
            onClick={() => {
              props.onClear()
              setOpen(false)
            }}
          >
            <span class="tick" />
            <span class="label">Clear issues</span>
          </button>
          <hr />
          <div class="qt-menu-label">Position</div>
          <div class="qt-corners" role="group" aria-label="Dock position">
            {CORNERS.map((c) => (
              <button key={c} class={`corner ${c}`} aria-pressed={props.corner === c} aria-label={c.replace('-', ' ')} onClick={() => props.onCorner(c)}>
                <i />
              </button>
            ))}
          </div>
          <hr />
          <div class="qt-menu-keys">
            <span>
              Toggle <kbd>⌥⇧Q</kbd>
            </span>
            <span>
              Inspect <kbd>⌥⇧C</kbd>
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

function rating(v: number, ni: number, poor: number) {
  return v >= poor ? 'poor' : v >= ni ? 'needs-improvement' : 'good'
}

/** A quiet badge for non-production measurements; hover lists every condition. */
function ConditionsBadge({ caps }: { caps: Capabilities }) {
  const tip = useTip(
    () => (
      <>
        <div class="qt-tip-title">Measurement conditions</div>
        <ul class="qt-findings" style={{ marginTop: '8px' }}>
          {describeConditions(caps).map((l) => (
            <li>{l}</li>
          ))}
        </ul>
      </>
    ),
    { delay: 200 },
  )
  const label =
    caps.react?.build === 'production' ? 'Prod' : caps.react?.build === 'profiling' ? 'Profiling' : caps.build === 'development' || caps.react?.build === 'development' ? 'Dev' : null
  if (!label) return null
  return (
    <button class={`qt-badge${label === 'Dev' ? ' dev' : ''}`} {...tip} aria-label={`${label} build: measurement conditions`}>
      {label}
    </button>
  )
}

function Vital({ doc, value, text, ni, poor }: { doc: MetricDoc; value: number | undefined; text: string; ni: number; poor: number }) {
  const tip = useTip(() => <MetricTip doc={doc} />, { interactive: true, delay: 250 })
  return (
    <button class="qt-vital" {...tip} aria-label={`${doc.full}: ${text}`}>
      <span class="name">{doc.name}</span>
      <span class={`num${value === undefined ? ' muted' : ''}`}>{text}</span>
      {value !== undefined && <span class={`dot ${rating(value, ni, poor)}`} />}
    </button>
  )
}

function SourceLink({ loc }: { loc: SourceLocation }) {
  return (
    <button class="qt-link mono" onClick={() => openInEditor(loc)} title={`Open ${loc.file}:${loc.line}`}>
      <span>
        {shortFile(loc.file)}:{loc.line}
      </span>
      <Icon.external />
    </button>
  )
}

function CodeBlock({ loc }: { loc: SourceLocation }) {
  const snippet = loc.snippet!
  return (
    <pre class="qt-code mono">
      {snippet.lines.map((text, i) => {
        const n = snippet.startLine + i
        return (
          <div class={`qt-line${n === loc.line ? ' hit' : ''}`}>
            <span class="ln num">{n}</span>
            <span class="tx">{text || ' '}</span>
          </div>
        )
      })}
    </pre>
  )
}

function formatDetail(key: string, value: string | number | boolean): string {
  if (typeof value !== 'number') return String(value)
  if (/^(bytes|transferSize|decodedSize)$/i.test(key)) return formatValue(value, 'bytes')
  if (/delay|processing|ms$|duration|load|time|ttfb|layout/i.test(key)) return `${value}ms`
  if (/px$/i.test(key)) return `${value}px`
  return String(value)
}

function inlineCode(text: string): string {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return escaped.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
}
