import { elementRef, isOwnNode } from '../../dom'
import type { LoAFEntry } from '../../loaf'
import { hotFrames, type ProfilerTrace } from '../../profiler'
import { recent } from '../../recent'
import { routes } from '../../routes'
import { withElementSnippet } from '../../sourcemap'
import { wasHidden } from '../../visibility'
import type { CollectorContext } from '../context'
import { navIdOf } from '../entry'
import { gesture, type Interaction, targetOf } from './events'
import { phasesOf } from './phases'
import { rendersIn } from './renders'
import { overlaps, scriptsOf } from './scripts'

/**
 * Records the interaction for INP and reports it when it targets the page's own UI.
 * Returns the frames its handlers ran in, so they aren't reported again as long frames.
 */
export async function reportInteraction(
  ctx: CollectorContext,
  { entry, start, duration }: Interaction,
  frames: LoAFEntry[],
  trace: ProfilerTrace | null,
): Promise<LoAFEntry[]> {
  // A hidden page doesn't paint, so its latency would measure the tab switch.
  if (wasHidden(start, start + duration)) return []

  // Count every interaction for the page's INP, even ones we can't attribute.
  routes().recordInteraction(start + duration, duration, navIdOf(entry))
  const target = targetOf(entry)
  if (!target || isOwnNode(target)) return []
  recent.addInteraction({ start, duration, name: entry.name, target: new WeakRef(target) })

  const end = start + duration
  // The frame(s) in which this event was processed, not later queued work.
  const handlerFrames = frames.filter((frame) => overlaps(frame, entry.processingStart, entry.processingEnd + 1))
  const ref = await withElementSnippet(elementRef(target))
  const scripts = await scriptsOf(handlerFrames, [entry.processingStart, entry.processingEnd])
  const phases = await phasesOf(
    entry,
    start,
    end,
    frames.filter((frame) => overlaps(frame, start, end)),
  )
  const profile = trace ? await hotFrames(trace, start, end) : undefined
  const renders = rendersIn(ctx, start, end)
  const action = gesture(entry.name)

  ctx.store.report(
    {
      fingerprint: `slow-interaction|${action}|${ref.selector}`,
      kind: 'slow-interaction',
      title: `Slow ${action} on ${ref.label}`,
      value: Math.round(duration),
      unit: 'ms',
      threshold: ctx.thresholds['slow-interaction'],
      page: routes().routeAt(end, navIdOf(entry)),
      element: ref,
      scripts,
      profile: profile?.length ? profile : undefined,
      phases,
      at: { start, end },
      renders: renders.length ? renders : undefined,
      details: {
        event: action,
        inputDelay: Math.round(entry.processingStart - start),
        processing: Math.round(entry.processingEnd - entry.processingStart),
        presentationDelay: Math.max(0, Math.round(end - entry.processingEnd)),
      },
    },
    { elements: [new WeakRef(target)] },
  )
  return handlerFrames
}
