import { buildFixes, EXPLAIN, type Fix, formatValue, type Issue } from '@quicktrace/core'

/** Where the budget and the measured value sit on the cost line, as fractions of its width. */
export interface CostScale {
  budgetAt: number
  valueAt: number
}

// The value lands short of the end, so the line reads as "this far", not "full".
const VALUE_AT = 0.86
// An issue within budget still shows the budget well inside the line.
const BUDGET_AT_MOST = 0.6

/** Places the budget and the value on one line drawn to scale. */
export function costScale(value: number, budget: number): CostScale {
  const scale = Math.max(value / VALUE_AT, budget / BUDGET_AT_MOST, Number.EPSILON)
  return { budgetAt: budget / scale, valueAt: value / scale }
}

/** The overrun, which takes the severity colour, and the rest of the sentence about the budget. */
export interface Overrun {
  over: string
  rest: string
}

/**
 * "553ms over · the 100ms budget" for times and sizes, where the overrun is a quantity;
 * "3× over · the 0.1 budget" for scores; "over · a 2× budget" for ratios,
 * where a multiple of a multiple would read as nonsense.
 */
export function overrunOf(issue: Pick<Issue, 'value' | 'unit' | 'threshold'>): Overrun {
  const budget = issue.threshold.needsImprovement
  const budgetText = formatValue(budget, issue.unit)
  if (issue.value <= budget) return { over: 'within', rest: `the ${budgetText} budget` }
  if (issue.unit === 'ratio') return { over: 'over', rest: `a ${budgetText} budget` }
  if (issue.unit === 'ms' || issue.unit === 'bytes')
    return { over: `${formatValue(issue.value - budget, issue.unit)} over`, rest: `the ${budgetText} budget` }

  const ratio = issue.value / Math.max(budget, Number.EPSILON)
  return {
    over: `${ratio < 10 ? ratio.toFixed(1).replace(/\.0$/, '') : Math.round(ratio)}× over`,
    rest: `the ${budgetText} budget`,
  }
}

/** The fix that resolves this issue, as the page's fix list groups it. */
export function fixFor(issues: Issue[], issue: Issue): Fix | undefined {
  return buildFixes(issues).find((fix) => fix.issues.some((member) => member.id === issue.id))
}

/** "−653ms first paint", "≈−313ms per update": what the fix buys, estimates marked. */
export function payoffText(fix: Pick<Fix, 'payoff'>): string {
  const { value, per, estimate } = fix.payoff
  return `${estimate ? '≈' : ''}${value}${per ? ` ${per}` : ''}`
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

/** Whether a resource is served from somewhere other than the dev server: relative URLs never are. */
function isThirdParty(url: string): boolean {
  if (!/^https?:\/\//.test(url)) return false
  return !LOCAL_HOSTS.has(new URL(url).hostname)
}

const isFirstRender = (details: Issue['details'] | undefined) =>
  details?.cause === 'initial' || details?.cause === 'mount'

/**
 * The general fixes for the issue's kind, minus the ones that can't apply: re-render advice
 * for a first render, script advice for a stylesheet, CSS advice for a script, and preconnecting to a file on your own server.
 */
export function tipsFor(issue: Pick<Issue, 'kind' | 'resourceURL'> & Partial<Pick<Issue, 'details'>>): string[] {
  const tips = EXPLAIN[issue.kind].fixes
  if (issue.kind === 'slow-render' && isFirstRender(issue.details)) {
    return tips.filter((tip) => !/re-render|Memoise/.test(tip))
  }

  const url = issue.resourceURL
  if (issue.kind !== 'render-blocking' || !url) return tips

  const path = url.split(/[?#]/)[0] ?? ''
  const isStylesheet = path.endsWith('.css')
  const isScript = /\.m?js$/.test(path)
  return tips.filter((tip) => {
    if (isStylesheet && /scripts?\b/i.test(tip)) return false
    if (isScript && /\bCSS\b/.test(tip)) return false
    if (/third-party/i.test(tip)) return isThirdParty(url)
    return true
  })
}
