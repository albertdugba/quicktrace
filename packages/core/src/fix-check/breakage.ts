import type { FixCheck } from '@quicktrace/protocol'
import type { PageError } from './page-errors'

export interface PageHealth {
  errors: PageError[]
  loadedAt: number
  isRendered: (file: string) => boolean
}

/** Why a check that looks fixed can't be trusted, or undefined when it can. */
export function breakageOf(check: FixCheck, health: PageHealth): string | undefined {
  const error = newError(check, health)
  if (error) return `the page has a new error, “${error.message}”`

  const isLoadProof = check.evidence === 'not-repeated' && ['load', 'recurring'].includes(check.trigger.type)
  if (isLoadProof && check.renderedIn && !health.isRendered(check.renderedIn))
    return `nothing from ${check.renderedIn} is on the page any more, so there was nothing to measure`

  return undefined
}

function newError(check: FixCheck, { errors, loadedAt }: PageHealth): PageError | undefined {
  const since = Math.max(check.errorsSince, loadedAt)

  return errors.find((error) => error.firstAt > check.measuredAt && error.lastAt >= since)
}
