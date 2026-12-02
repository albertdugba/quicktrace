import type { Issue, IssueKind, Severity, SourceLocation } from '@quicktrace/protocol'
import { primaryLocation } from './format'
import { formatValue } from './format-value'

/**
 * Issues turned into fixes: what to do, what it fixes, and roughly what it buys.
 *
 * Issues with one root cause become one fix: a slow click and the forced reflow
 * inside its handler; a heavy image and that same image being oversized. Each
 * fix leads with an action ("Batch the layout reads in `arrange()`") and an
 * estimated payoff ("−787ms per click"), so the list answers "what do I do?".
 */
export interface Fix {
  /** The issue the fix is about (its root cause); selecting the fix opens it. */
  primary: Issue
  /** Every issue this fix resolves, primary first. */
  issues: Issue[]
  severity: Severity
  /** The action, with `code` spans: "Batch the layout reads in `arrange()`". */
  action: string
  /** What's wrong, briefly: 'makes the click on "Arrange tiles" take 832ms'. */
  why: string
  /** Where to make the change. */
  where?: SourceLocation
  /** "−787ms" and what it's per ("per click"). Estimates are marked. */
  payoff: { value: string; per?: string; estimate?: boolean }
  /** Bigger is more worth fixing; used for ordering. */
  weight: number
}

const CODE_KINDS: IssueKind[] = ['forced-reflow', 'long-frame', 'slow-render', 'slow-interaction']
/** Within a code fix, the cause leads, the symptom follows. */
const CAUSE_ORDER: IssueKind[] = ['forced-reflow', 'long-frame', 'slow-render', 'slow-interaction']

const fileOf = (url = '') => url.split('?')[0]!.split('/').pop() || url
const method = (name = '') => name.split('.').pop()!.replace(/\(\)$/, '')
const bare = (label = '') => label.replace(/^<[^>]+>\s*/, '')
const num = (i: Issue, key: string) => Number(i.details[key] ?? 0)

/** The app function an issue is about: its call site, else the hottest app function. */
function codeFunction(i: Issue): { name: string; file: string } | undefined {
  const call = i.callSite
  if (call?.source && call.functionName && !/^[A-Z][\w$]*$/.test(call.functionName))
    return { name: call.functionName, file: call.source.file }
  const hot = i.profile
    ?.filter((p) => !p.library && p.source && p.selfMs > 0 && p.functionName !== '(anonymous)')
    .sort((a, b) => b.selfMs - a.selfMs)[0]
  if (hot?.source) return { name: hot.functionName, file: hot.source.file }
  return undefined
}

/** One code change or one file fixes it everywhere, so these group across pages. */
function rootKey(i: Issue): string {
  if ((i.kind === 'heavy-resource' || i.kind === 'oversized-image') && i.resourceURL)
    return `res|${i.resourceURL.split('?')[0]}`
  if (CODE_KINDS.includes(i.kind)) {
    const fn = codeFunction(i)
    if (fn) return `fn|${fn.file}|${method(fn.name)}`
  }
  return `one|${i.id}`
}

const severityOf = (list: Issue[]): Severity => (list.some((i) => i.severity === 'poor') ? 'poor' : 'needs-improvement')

function gesture(i: Issue | undefined): string {
  const e = String(i?.details.event ?? 'click')
  return e.startsWith('key') ? 'key' : e === 'click' || e.startsWith('pointer') ? 'click' : e
}

function interactionPhrase(i: Issue): string {
  const target = i.element ? ` on ${bare(i.element.label)}` : ''
  const event = String(i.details.event ?? 'click')
  return `makes the ${event === 'keypress' ? 'keypress' : event}${target} take ${formatValue(i.value, i.unit)}`
}

function actionFor(primary: Issue, group: Issue[]): string {
  const fn = codeFunction(primary)
  const fnText = fn ? `\`${method(fn.name)}()\`` : undefined
  switch (primary.kind) {
    case 'forced-reflow':
      return fnText ? `Batch the layout reads in ${fnText}` : 'Batch layout reads and writes'
    case 'long-frame':
      return fnText ? `Break up the work in ${fnText}` : 'Break up the long task'
    case 'slow-render': {
      const trigger = primary.renders?.find((r) => r.isTrigger)?.component
      const widest = [...(primary.renders ?? [])].sort((a, b) => b.count - a.count)[0]
      const cause = String(primary.details.cause ?? 'state')
      if (cause === 'initial' || cause === 'mount')
        return widest && widest.count > 1
          ? `Render fewer \`<${widest.component}>\` up front`
          : `Make \`<${trigger ?? primary.component ?? 'component'}>\` mount faster`
      if (/took .* to re-render/.test(primary.title)) {
        const slow = /<([^>]+)>/.exec(primary.title)?.[1]
        return `Make \`<${slow}>\` cheaper to render`
      }
      return widest && widest.count > 1
        ? `Stop re-rendering ${widest.count.toLocaleString()} × \`<${widest.component}>\``
        : `Make \`<${trigger ?? 'component'}>\` render less`
    }
    case 'slow-interaction':
      return fnText
        ? `Speed up ${fnText}`
        : `Make the ${gesture(primary) === 'key' ? 'typing' : gesture(primary)} on ${bare(primary.element?.label) || 'the page'} respond faster`
    case 'heavy-resource': {
      const file = `\`${fileOf(primary.resourceURL)}\``
      const type = String(primary.details.type ?? '')
      if (type === 'image')
        return group.some((i) => i.kind === 'oversized-image') ? `Resize and compress ${file}` : `Compress ${file}`
      if (type === 'script') return `Split or lazy-load ${file}`
      if (type === 'font') return `Subset ${file}`
      return `Shrink ${file}`
    }
    case 'oversized-image':
      return `Serve \`${fileOf(primary.resourceURL)}\` at its display size`
    case 'layout-shift':
      return primary.culprit
        ? `Reserve space for \`${bare(primary.culprit.label)}\``
        : `Reserve space above \`${bare(primary.element?.label) || 'the content'}\``
    case 'slow-lcp':
      return `Show \`${bare(primary.element?.label) || 'the main content'}\` sooner`
    case 'render-blocking':
      return `Stop \`${fileOf(primary.resourceURL)}\` blocking the first paint`
  }
}

function whyFor(primary: Issue, group: Issue[]): string {
  const interaction = group.find((i) => i.kind === 'slow-interaction')
  if (interaction && primary !== interaction) return interactionPhrase(interaction)
  switch (primary.kind) {
    case 'forced-reflow':
      return num(primary, 'layoutReads')
        ? `${num(primary, 'layoutReads').toLocaleString()} forced layouts, ${formatValue(primary.value, 'ms')} in total`
        : `${formatValue(primary.value, 'ms')} of forced layout`
    case 'long-frame':
      return `blocks the page for ${formatValue(num(primary, 'frameDuration') || primary.value, 'ms')}`
    case 'slow-render':
      return `${formatValue(num(primary, 'renderMs') || primary.value, 'ms')} per update, ${num(primary, 'componentsRendered').toLocaleString()} components`
    case 'slow-interaction':
      return interactionPhrase(primary)
    case 'heavy-resource': {
      const over = group.find((i) => i.kind === 'oversized-image')
      return `${formatValue(primary.value, 'bytes')}${over ? `, shown ${Math.round(over.value)}× smaller` : ''}`
    }
    case 'oversized-image':
      return `${Math.round(primary.value)}× more pixels than shown`
    case 'layout-shift':
      return `content jumps ${Math.abs(num(primary, 'verticalMovePx'))}px`
    case 'slow-lcp':
      return `the main content appears at ${formatValue(primary.value, 'ms')}`
    case 'render-blocking':
      return `delays the first paint by ${formatValue(primary.value, 'ms')}`
  }
}

/** Bytes an image needs at its display size, as modern-format (AVIF/WebP) photo data. */
function bytesAtDisplaySize(over: Issue): number | undefined {
  const [w, h] = String(over.details.displayedSize ?? '')
    .split('×')
    .map(Number)
  const dpr = num(over, 'devicePixelRatio') || 1
  return w && h ? w * h * dpr * dpr * 0.25 : undefined
}

function payoffFor(primary: Issue, group: Issue[]): Fix['payoff'] {
  const interaction = group.find((i) => i.kind === 'slow-interaction')
  const per = interaction ? `per ${gesture(interaction)}` : undefined
  switch (primary.kind) {
    case 'forced-reflow':
      return { value: `−${formatValue(primary.value, 'ms')}`, per: per ?? 'per run' }
    case 'long-frame':
      return { value: `−${formatValue(primary.value, 'ms')}`, per: 'blocking per task' }
    case 'slow-render':
      return {
        value: `−${formatValue(num(primary, 'renderMs') || primary.value, 'ms')}`,
        per: per ?? 'per update',
        estimate: true,
      }
    case 'slow-interaction':
      // Most of a slow interaction's time is the work that a fix removes; keep a frame's worth.
      return {
        value: `−${formatValue(Math.max(0, primary.value - 50), 'ms')}`,
        per: `per ${gesture(primary)}`,
        estimate: true,
      }
    case 'heavy-resource': {
      const over = group.find((i) => i.kind === 'oversized-image')
      const target = over ? bytesAtDisplaySize(over) : undefined
      const saved = Math.max(0, primary.value - (target ?? primary.value * 0.3))
      const slow4g = (saved * 8) / 1_600_000
      return {
        value: `−${formatValue(saved, 'bytes')}`,
        per: slow4g >= 0.5 ? `≈${slow4g.toFixed(1)}s on slow 4G` : undefined,
        estimate: true,
      }
    }
    case 'oversized-image':
      return { value: `−${Math.round((1 - 1 / Math.max(1, primary.value)) * 100)}%`, per: 'pixels' }
    case 'layout-shift':
      return { value: `CLS −${primary.value.toFixed(2)}` }
    case 'slow-lcp':
      return {
        value: `−${formatValue(Math.max(0, primary.value - primary.threshold.needsImprovement), 'ms')}`,
        per: 'to budget',
      }
    case 'render-blocking':
      return { value: `−${formatValue(primary.value, 'ms')}`, per: 'first paint' }
  }
}

/** Fixes for a list of issues, most worth doing first. */
export function buildFixes(issues: Issue[]): Fix[] {
  const groups = new Map<string, Issue[]>()
  for (const i of issues) groups.set(rootKey(i), [...(groups.get(rootKey(i)) ?? []), i])

  const fixes = [...groups.values()].map((group) => {
    const ordered = [...group].sort(
      (a, b) =>
        (a.kind === 'heavy-resource' ? -1 : 0) - (b.kind === 'heavy-resource' ? -1 : 0) ||
        (CAUSE_ORDER.indexOf(a.kind) + 1 || 99) - (CAUSE_ORDER.indexOf(b.kind) + 1 || 99) ||
        Number(b.severity === 'poor') - Number(a.severity === 'poor') ||
        b.value / b.threshold.poor - a.value / a.threshold.poor,
    )
    const primary = ordered[0]!
    return {
      primary,
      issues: ordered,
      severity: severityOf(group),
      action: actionFor(primary, ordered),
      why: whyFor(primary, ordered),
      where: primaryLocation(primary) ?? primary.element?.source,
      payoff: payoffFor(primary, ordered),
      weight:
        Math.max(...group.map((i) => i.value / Math.max(i.threshold.poor, Number.EPSILON))) +
        (severityOf(group) === 'poor' ? 100 : 0),
    } satisfies Fix
  })
  return fixes.sort((a, b) => b.weight - a.weight)
}
