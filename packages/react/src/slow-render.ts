import { elementRef, type Quicktrace, withElementSnippet } from '@quicktrace/core'
import type { ElementRef } from '@quicktrace/protocol'
import { blamedOf, type CommitShape, fingerprintOf, shapeOf, titleOf } from './commit-shape'
import type { Commit } from './model'
import { commitCost, rank, toSummary } from './summary'

/** Reports a commit over the slow-render budget as an issue. */
export async function reportSlowCommit(qt: Quicktrace, commit: Commit) {
  const totalMs = commitCost(commit)
  if (totalMs < qt.thresholds['slow-render'].needsImprovement) return

  const shape = shapeOf(commit, totalMs)
  const triggerElement = shape.trigger.host?.deref()
  const element = triggerElement ? await withElementSnippet(elementRef(triggerElement)) : undefined
  const definition = await definitionSnippet(shape)

  qt.store.report(
    {
      fingerprint: fingerprintOf(shape),
      kind: 'slow-render',
      title: titleOf(shape),
      value: Math.round(totalMs),
      unit: 'ms',
      threshold: qt.thresholds['slow-render'],
      page: qt.routes.current(),
      element,
      callSite: callSiteFor(shape, definition, element),
      renders: rank([...commit.aggregates]).map(toSummary),
      at: { start: commit.at - totalMs, end: commit.at },
      details: detailsOf(shape, commit),
    },
    triggerElement ? { elements: [new WeakRef(triggerElement)] } : undefined,
  )
}

function callSiteFor(
  shape: CommitShape,
  definition: Awaited<ReturnType<typeof definitionSnippet>>,
  element: ElementRef | undefined,
) {
  if (definition?.source) return { functionName: blamedOf(shape).component, source: definition.source }
  if (element?.source) return { functionName: shape.trigger.component, source: element.source }
  return undefined
}

/** The blamed component's definition with a code snippet, when the bundler plugin told us where it is. */
async function definitionSnippet(shape: CommitShape) {
  const { definition } = blamedOf(shape)
  if (!definition) return undefined
  return withElementSnippet({ source: { file: definition.file, line: definition.line, column: 1 } })
}

function detailsOf(shape: CommitShape, commit: Commit) {
  return {
    componentsRendered: shape.componentCount,
    cause: shape.phase === 'update' ? 'state' : shape.phase,
    renderMs: Math.round(shape.totalMs),
    rerenderedOnlyBecauseParent: shape.parentOnlyCount,
    ...(commit.priority ? { priority: commit.priority } : {}),
    ...(commit.cascading ? { cascading: true } : {}),
  }
}
