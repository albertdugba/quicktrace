import type { CodeFrame, Issue } from '@quicktrace/protocol'
import { elementRef } from '../../dom'
import { routes } from '../../routes'
import { withElementSnippet } from '../../sourcemap'
import { isIgnoredURL, resolveFrames } from '../../stack'
import type { CollectorContext } from '../context'
import { apisByUse, type CallSite, mostReadTarget } from './call-sites'

const MAX_REFLOW_WINDOWS = 50

/** Compare method names without their class (`arrange` vs `Board.arrange`). */
const method = (name = '') => name.split('.').pop()!.replace(/\(\)$/, '')

/** `file|method` for every app frame on the stack. */
function appFunctionsOnStack(stack: CodeFrame[]): Set<string> {
  const appFrames = stack.filter((frame) => frame.source && !frame.library)
  return new Set(
    appFrames.map((frame) => `${frame.source!.file}|${method(frame.functionName || frame.source!.functionName)}`),
  )
}

/**
 * Rough frame-level reports that this exact one replaces. They name whichever
 * function the frame data or CPU samples pointed at: this one or a caller of it
 * (an event handler), so they match anywhere in the stack.
 */
function roughReportsFor(context: CollectorContext, stack: CodeFrame[]): Issue[] {
  const onStack = appFunctionsOnStack(stack)
  const isRough = (issue: Issue) =>
    issue.kind === 'forced-reflow' && issue.details.layoutReads === undefined && !!issue.callSite?.source

  return context.store
    .list()
    .filter(isRough)
    .filter((issue) => onStack.has(`${issue.callSite!.source!.file}|${method(issue.callSite!.functionName)}`))
}

function rememberReflowWindow(context: CollectorContext, site: CallSite, end: number) {
  context.reflowWindows.push([site.startedAt, end])
  if (context.reflowWindows.length > MAX_REFLOW_WINDOWS) context.reflowWindows.shift()
}

function titleFor(callSite: CodeFrame | undefined): string {
  const functionName = callSite?.functionName || callSite?.source?.functionName
  return `Forced reflow in ${functionName ? `${functionName}()` : (callSite?.source?.file ?? 'script')}`
}

/** Reports one call site's forced reflows at its exact line, replacing rougher reports of the same code. */
export async function reportCallSite(context: CollectorContext, site: CallSite, end: number) {
  rememberReflowWindow(context, site, end)

  const appFrames = site.frames.filter((frame) => !isIgnoredURL(frame.url)).slice(0, 8)
  const stack = await resolveFrames(appFrames)
  const callSite = stack.find((frame) => frame.source && !frame.library) ?? stack[0]

  const target = mostReadTarget(site)
  const element = target?.isConnected ? await withElementSnippet(elementRef(target)) : undefined

  const replaced = roughReportsFor(context, stack)

  for (const old of replaced) context.store.remove(old.id)

  const issue = context.store.report(
    {
      fingerprint: `forced-reflow|${site.key}`,
      kind: 'forced-reflow',
      title: titleFor(callSite),
      value: Math.round(site.totalMs),
      unit: 'ms',
      threshold: context.thresholds['forced-reflow'],
      page: routes().routeAt(site.startedAt),
      element,
      callSite,
      stack,
      at: { start: site.startedAt, end },
      details: {
        layoutReads: site.reads,
        readVia: apisByUse(site).slice(0, 3).join(', '),
        avgReadMs: Number((site.totalMs / site.reads).toFixed(2)),
      },
    },
    target ? { elements: [new WeakRef(target)] } : undefined,
  )

  // Frames the rough report was tied to belong to this issue now.
  if (issue) for (const old of replaced) context.thread?.retag(old.fingerprint, issue.fingerprint)
}
