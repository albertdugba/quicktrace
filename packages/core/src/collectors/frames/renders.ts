import type { CollectorContext } from '../context'

/** Components that rendered between two timestamps, from every framework adapter. */
export function rendersIn(ctx: CollectorContext, start: number, end: number) {
  return ctx.renderSources.flatMap((source) => source.rendersBetween(start, end))
}
