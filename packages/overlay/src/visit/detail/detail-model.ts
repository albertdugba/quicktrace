import { buildFixes, EXPLAIN, type Fix, formatValue, type Issue } from '@quicktrace/core'

export interface CostScale {
  budgetAt: number
  valueAt: number
}

const VALUE_AT = 0.86
const BUDGET_AT_MOST = 0.6

/** Places the budget and the value on one line drawn to scale. */
export function costScale(value: number, budget: number): CostScale {
  const scale = Math.max(value / VALUE_AT, budget / BUDGET_AT_MOST, Number.EPSILON)
  return { budgetAt: budget / scale, valueAt: value / scale }
}

export interface Overrun {
  over: string
  rest: string
}

/** "553ms over · the 100ms budget"; scores and ratios read as multiples instead. */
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

function isThirdParty(url: string): boolean {
  if (!/^https?:\/\//.test(url)) return false
  return !LOCAL_HOSTS.has(new URL(url).hostname)
}

const isFirstRender = (details: Issue['details'] | undefined) =>
  details?.cause === 'initial' || details?.cause === 'mount'

/** The general fixes for the issue's kind, minus the ones that can't apply. */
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
