import type { Issue } from '@quicktrace/core'
import { numeric } from '../measure'

export type ComponentRender = NonNullable<Issue['renders']>[number]

export interface RenderFacts {
  rendered: number
  wasted: number
  isMount: boolean
  trigger: string | undefined
  totalMs: number
  slowest: ComponentRender[]
  widest: ComponentRender | undefined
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
