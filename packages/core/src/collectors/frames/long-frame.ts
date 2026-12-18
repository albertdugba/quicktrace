import type { HotFrame } from '@quicktrace/protocol'
import { elementRef } from '../../dom'
import type { LoAFEntry } from '../../loaf'
import { hotFrames, type ProfilerTrace } from '../../profiler'
import { routes } from '../../routes'
import { withElementSnippet } from '../../sourcemap'
import type { CollectorContext } from '../context'
import { navigationIdOf } from '../entry'
import { rendersIn } from './renders'
import { describeScript, elementFromInvoker, scriptKey, scriptsOf } from './scripts'

const ANONYMOUS = '(anonymous)'

/**
 * The hottest app function in the samples, as a name: a named function first;
 * anonymous callbacks are named by their file and line.
 */
export function hotFunctionName(profile: HotFrame[]): string | undefined {
  const hot =
    profile.find((frame) => !frame.library && frame.functionName !== ANONYMOUS) ??
    profile.find((frame) => !frame.library)
  if (hot && hot.functionName !== ANONYMOUS) return `${hot.functionName}()`
  if (hot?.source) return `${hot.source.file.split('/').pop()}:${hot.source.line}`

  return undefined
}

/** Reports a long animation frame that no interaction claimed. */
export async function reportLongFrame(context: CollectorContext, frame: LoAFEntry, trace: ProfilerTrace | null) {
  const scripts = await scriptsOf([frame])
  // A frame that only ran Quicktrace's own code is not the app's problem.
  if (frame.scripts.length > 0 && scripts.length === 0) return

  const end = frame.startTime + frame.duration
  const top = scripts[0]
  const profile = trace ? await hotFrames({ trace, start: frame.startTime, end }) : []
  const where = hotFunctionName(profile) ?? (top ? describeScript(top) : 'style and layout work')
  const invoker = top ? elementFromInvoker(top.invoker) : undefined
  const renders = rendersIn(context, frame.startTime, end)
  const element = invoker ? await withElementSnippet(elementRef(invoker)) : undefined

  context.store.report(
    {
      fingerprint: `long-frame|${top ? scriptKey(top) : 'render'}`,
      kind: 'long-frame',
      title: `Main thread blocked by ${where}`,
      value: Math.round(frame.blockingDuration),
      unit: 'ms',
      threshold: context.thresholds['long-frame'],
      page: routes().routeAt(end, navigationIdOf(frame)),
      element,
      scripts,
      profile: profile.length ? profile : undefined,
      renders: renders.length ? renders : undefined,
      at: { start: frame.startTime, end },
      details: {
        frameDuration: Math.round(frame.duration),
        scriptTime: Math.round(frame.scripts.reduce((sum, script) => sum + script.duration, 0)),
        styleAndLayout: frame.styleAndLayoutStart ? Math.round(end - frame.styleAndLayoutStart) : 0,
      },
    },
    invoker ? { elements: [new WeakRef(invoker)] } : undefined,
  )
}
