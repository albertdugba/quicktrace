import type { HotFrame, RenderSummary, ScriptAttribution } from '@quicktrace/protocol'
import { elementRef } from '../../dom'
import type { LoAFEntry, LoAFScript } from '../../loaf'
import { hotFrames, type ProfilerTrace } from '../../profiler'
import { routes } from '../../routes'
import { QUICKTRACE_LIBRARY, resolveScripts, withElementSnippet } from '../../sourcemap'
import type { CollectorContext } from '../context'
import { navIdOf } from '../entry'
import { rendersIn } from './renders'
import { describeScript, elementFromInvoker, isOwnScript, scriptKey, toAttribution } from './scripts'

// Renders can commit up to a frame after the script that forced layout.
const RENDER_SLACK_MS = 16

type CallSite = { functionName: string; source: NonNullable<ScriptAttribution['source']> }

/** Reports each script in the frame that forced layout over budget, unless the exact-line capture already did. */
export async function reportForcedReflows(ctx: CollectorContext, frame: LoAFEntry, trace: ProfilerTrace | null) {
  const end = frame.startTime + frame.duration
  if (ctx.reflowWindows.some(([from, to]) => from < end && to > frame.startTime)) return

  for (const script of frame.scripts) {
    if (isOwnScript(script)) continue
    if (toAttribution(script).forcedLayoutDuration < ctx.thresholds['forced-reflow'].needsImprovement) continue
    // Seen one: turn on exact-line capture for the next time it happens.
    ctx.armReflowCapture?.()
    await reportReflow(ctx, frame, script, trace)
  }
}

async function reportReflow(ctx: CollectorContext, frame: LoAFEntry, raw: LoAFScript, trace: ProfilerTrace | null) {
  const base = toAttribution(raw)
  const script = (await resolveScripts([base], new Map([[base, raw.sourceURL]])))[0] ?? base
  if (script.library === QUICKTRACE_LIBRARY) return

  const el = elementFromInvoker(raw.invoker)
  const element = el ? await withElementSnippet(elementRef(el)) : undefined
  // The frame data only names the script that was running (often a framework's
  // scheduler). CPU samples and render data from the same moment point at the
  // app code that was actually involved.
  const start = raw.startTime
  const end = raw.startTime + raw.duration
  const profile = trace ? await hotFrames(trace, start, end) : []
  const renders = rendersIn(ctx, start, end + RENDER_SLACK_MS)
  const callSite = callSiteOf(script, profile)
  const culprit = culpritOf(script, callSite, renders)

  ctx.store.report(
    {
      fingerprint: `forced-reflow|${scriptKey(base)}|${callSite ? `${callSite.source.file}:${callSite.source.line}` : ''}`,
      kind: 'forced-reflow',
      title:
        script.library && callSite
          ? `Forced reflow during ${culprit} (inside ${script.library})`
          : `Forced reflow in ${culprit}`,
      value: script.forcedLayoutDuration,
      unit: 'ms',
      threshold: ctx.thresholds['forced-reflow'],
      page: routes().routeAt(frame.startTime, navIdOf(frame)),
      element,
      callSite,
      scripts: [script],
      profile: profile.length ? profile : undefined,
      renders: renders.length ? renders : undefined,
      at: { start, end },
      details: {
        scriptDuration: base.duration,
        invoker: base.invoker,
        ...(script.library ? { runningInside: script.library } : {}),
      },
    },
    el ? { elements: [new WeakRef(el)] } : undefined,
  )
}

/** App code the reflow came from: the script itself when it's app code, else the hottest sampled app function. */
export function callSiteOf(script: ScriptAttribution, profile: HotFrame[]): CallSite | undefined {
  if (script.source && !script.library) {
    return { functionName: script.source.functionName ?? script.functionName, source: script.source }
  }
  const hot = profile.find((frame) => !frame.library && frame.source)
  return hot?.source ? { functionName: hot.functionName, source: hot.source } : undefined
}

function culpritOf(script: ScriptAttribution, callSite: CallSite | undefined, renders: RenderSummary[]): string {
  if (callSite) return `${callSite.functionName}()`
  if (renders[0]) return `<${renders[0].component}> render`
  return describeScript(script)
}
