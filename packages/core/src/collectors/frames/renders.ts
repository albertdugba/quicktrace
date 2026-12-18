import type { CollectorContext } from '../context'

/** Components that rendered between two timestamps, from every framework adapter. */
export function rendersIn(context: CollectorContext, start: number, end: number) {
  return context.renderSources.flatMap((source) => source.rendersBetween(start, end))
}
