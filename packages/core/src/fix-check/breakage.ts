import type { FixCheck } from '@quicktrace/protocol'
import type { PageError } from './page-errors'

/** What the page looks like when a check is about to be called fixed. */
export interface PageHealth {
  errors: PageError[]
  /** When this page load began (epoch ms). */
  loadedAt: number
  /** Whether anything rendered from this source file is on the page. */
  isRendered: (file: string) => boolean
}

/**
 * Why a check that looks fixed can't be trusted, or undefined when it can. A
 * broken page is fast: work that throws or never renders is not over budget.
 */
export function breakageOf(check: FixCheck, health: PageHealth): string | undefined {
  const error = newError(check, health)
  if (error) return `the page has a new error, “${error.message}”`

  // After a click, an element may be gone for good reason: a closed menu, a new page.
  const isLoadProof = check.evidence === 'not-repeated' && ['load', 'recurring'].includes(check.trigger.type)
  if (isLoadProof && check.renderedIn && !health.isRendered(check.renderedIn))
    return `nothing from ${check.renderedIn} is on the page any more, so there was nothing to measure`

  return undefined
}

/** An error the page did not have when the problem was measured, raised in this page load. */
function newError(check: FixCheck, { errors, loadedAt }: PageHealth): PageError | undefined {
  const since = Math.max(check.errorsSince, loadedAt)

  return errors.find((error) => error.firstAt > check.measuredAt && error.lastAt >= since)
}
