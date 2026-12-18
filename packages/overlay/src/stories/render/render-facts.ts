import type { Issue } from '@quicktrace/core'
import { numeric } from '../measure'

export type ComponentRender = NonNullable<Issue['renders']>[number]

/** The numbers a render story is told from. */
export interface RenderFacts {
  rendered: number
  /** Components that re-rendered only because their parent did. */
  wasted: number
  isMount: boolean
  trigger: string | undefined
  totalMs: number
  /** The three slowest components, slowest first. */
  slowest: ComponentRender[]
  /** The component rendered most often. */
  widest: ComponentRender | undefined
  /** Render time not spent in the slowest three. */
  rest: number
}

const sumOf = (renders: ComponentRender[], pick: (render: ComponentRender) => number) =>
  renders.reduce((total, render) => total + pick(render), 0)

export function renderFacts(issue: Issue): RenderFacts {
  const renders = issue.renders ?? []
  const cause = String(issue.details.cause ?? 'state')
  const totalMs = numeric(issue, 'renderMs') || issue.value
  const slowest = [...renders].sort((left, right) => right.selfMs - left.selfMs).slice(0, 3)

  return {
    rendered: numeric(issue, 'componentsRendered') || sumOf(renders, (render) => render.count),
    wasted: numeric(issue, 'rerenderedOnlyBecauseParent'),
    isMount: cause === 'initial' || cause === 'mount',
    trigger: renders.find((render) => render.isTrigger)?.component ?? issue.callSite?.functionName,
    totalMs,
    slowest,
    widest: [...renders].sort((left, right) => right.count - left.count)[0],
    rest: Math.max(0, totalMs - sumOf(slowest, (render) => render.selfMs)),
  }
}
