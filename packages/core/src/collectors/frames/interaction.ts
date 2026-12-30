import { elementRef, isOwnNode } from '../../dom'
import type { EventTimingEntry, LoAFEntry } from '../../loaf'
import { hotFrames, type ProfilerTrace } from '../../profiler'
import { recent } from '../../recent'
import { routes } from '../../routes'
import { withElementSnippet } from '../../sourcemap'
import { wasHidden } from '../../visibility'
import type { CollectorContext } from '../context'
import { navigationIdOf } from '../entry'
import { gesture, type Interaction, targetOf } from './events'
import { phasesOf } from './phases'
import { rendersIn } from './renders'
import { overlaps, scriptsOf } from './scripts'

interface ReportInteractionOptions {
  context: CollectorContext
  interaction: Interaction
  frames: LoAFEntry[]
  trace: ProfilerTrace | null
}

interface InteractionWindow {
  entry: EventTimingEntry
  start: number
  end: number
}

/** Input delay, handler time and the wait for the next paint, in whole milliseconds. */
const phaseDetails = ({ entry, start, end }: InteractionWindow) => ({
  inputDelay: Math.round(entry.processingStart - start),
  processing: Math.round(entry.processingEnd - entry.processingStart),
  presentationDelay: Math.max(0, Math.round(end - entry.processingEnd)),
})

/** What ran while the interaction was handled: scripts, phases, hot functions and renders. */
async function gatherEvidence(
  context: CollectorContext,
  { entry, start, end }: InteractionWindow,
  handlerFrames: LoAFEntry[],
  frames: LoAFEntry[],
  trace: ProfilerTrace | null,
) {
  const framesInWindow = frames.filter((frame) => overlaps(frame, start, end))
  const profile = trace ? await hotFrames({ trace, start, end }) : undefined
  const renders = rendersIn(context, start, end)

  return {
    scripts: await scriptsOf(handlerFrames, [entry.processingStart, entry.processingEnd]),
    phases: await phasesOf({ event: entry, start, end, frames: framesInWindow }),
    profile: profile?.length ? profile : undefined,
    renders: renders.length ? renders : undefined,
  }
}

/**
 * Records the interaction for INP and reports it when it targets the page's own UI.
 * Returns the frames its handlers ran in, so they aren't reported again as long frames.
 */
export async function reportInteraction({
  context,
  interaction: { entry, start, duration },
  frames,
  trace,
}: ReportInteractionOptions): Promise<LoAFEntry[]> {
  const end = start + duration

  // A hidden page doesn't paint, so its latency would measure the tab switch.
  if (wasHidden(start, end)) return []

  const target = targetOf(entry)
  if (isOwnNode(target)) return []

  // Count every other interaction for the page's INP, even ones we can't attribute.
  routes().recordInteraction(end, duration, navigationIdOf(entry))
  if (!target) return []

  const targetRef = elementRef(target)
  recent.addInteraction({
    start,
    duration,
    name: entry.name,
    target: new WeakRef(target),
    label: targetRef.label,
    selector: targetRef.selector,
    component: targetRef.component,
  })

  // The frame(s) in which this event was processed, not later queued work.
  const handlerFrames = frames.filter((frame) => overlaps(frame, entry.processingStart, entry.processingEnd + 1))
  const timing = { entry, start, end }
  const ref = await withElementSnippet(targetRef)
  const evidence = await gatherEvidence(context, timing, handlerFrames, frames, trace)
  const action = gesture(entry.name)

  context.store.report(
    {
      fingerprint: `slow-interaction|${action}|${ref.selector}`,
      kind: 'slow-interaction',
      title: `Slow ${action} on ${ref.label}`,
      value: Math.round(duration),
      unit: 'ms',
      threshold: context.thresholds['slow-interaction'],
      page: routes().routeAt(end, navigationIdOf(entry)),
      element: ref,
      ...evidence,
      at: { start, end },
      details: { event: action, ...phaseDetails(timing) },
    },
    { elements: [new WeakRef(target)] },
  )

  return handlerFrames
}
