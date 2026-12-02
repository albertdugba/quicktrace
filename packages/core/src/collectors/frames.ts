import type { InteractionPhase, ScriptAttribution } from '@quicktrace/protocol'
import { cleanURL, elementRef, isOwnNode } from '../dom'
import type { EventTimingEntry, LoAFEntry, LoAFScript } from '../loaf'
import { supports } from '../loaf'
import { hotFrames } from '../profiler'
import { QUICKTRACE_LIBRARY, resolveScripts, withElementSnippet } from '../sourcemap'
import { isIgnoredURL } from '../stack'
import { routes } from '../routes'
import { recent } from '../recent'
import { trackVisibility, wasHidden } from '../visibility'
import type { CollectorContext } from './context'

/** Scripts from Quicktrace itself or other dev tools are never blamed. */
const OWN_SCRIPT = { test: (url: string) => isIgnoredURL(url) }

function toAttribution(s: LoAFScript): ScriptAttribution {
  return {
    invoker: s.invoker,
    invokerType: s.invokerType,
    sourceURL: s.sourceURL ? cleanURL(s.sourceURL) : '',
    functionName: s.sourceFunctionName,
    charPosition: s.sourceCharPosition,
    line: s.sourceLine || undefined,
    column: s.sourceColumn || undefined,
    duration: Math.round(s.duration),
    // Prefer the split style + layout fields where the browser has them.
    forcedLayoutDuration: Math.round(
      s.forcedStyleDuration !== undefined || s.forcedLayoutDuration !== undefined
        ? (s.forcedStyleDuration ?? 0) + (s.forcedLayoutDuration ?? 0)
        : s.forcedStyleAndLayoutDuration,
    ),
  }
}

/** App scripts first (longest first), then library code; resolved to original sources. */
async function scriptsOf(frames: LoAFEntry[], window?: [number, number]): Promise<ScriptAttribution[]> {
  const raw = new Map<ScriptAttribution, string>()
  const scripts = frames
    .flatMap((f) => f.scripts)
    .filter((s) => !OWN_SCRIPT.test(s.sourceURL))
    // For an interaction, only scripts that started while it was being processed.
    .filter((s) => !window || (s.startTime >= window[0] - 1 && s.startTime <= window[1] + 1))
    .map((s) => {
      const a = toAttribution(s)
      raw.set(a, s.sourceURL)
      return a
    })
    .sort((a, b) => b.duration - a.duration)
    .slice(0, 8)
  const resolved = (await resolveScripts(scripts, raw)).filter((s) => s.library !== QUICKTRACE_LIBRARY)
  return resolved.sort((a, b) => Number(!!a.library) - Number(!!b.library) || b.duration - a.duration)
}

const clip = (a: number, b: number, from: number, to: number) => Math.max(0, Math.min(b, to) - Math.max(a, from))

/**
 * Splits an interaction into input delay, processing and presentation and says
 * what filled each: scripts from LoAF (clipped to the phase, as web-vitals'
 * attribution does) and the frame's style/layout work. What's left is reported
 * as unattributed rather than hidden.
 */
async function phasesOf(e: EventTimingEntry, start: number, end: number, frames: LoAFEntry[]): Promise<InteractionPhase[]> {
  const defs: Array<[InteractionPhase['name'], number, number]> = [
    ['Input delay', start, e.processingStart],
    ['Processing', e.processingStart, e.processingEnd],
    ['Presentation', e.processingEnd, end],
  ]
  const raw = new Map<ScriptAttribution, string>()
  const pieces: Array<{ phase: number; script?: ScriptAttribution; label?: string; ms: number }> = []
  for (const f of frames) {
    for (const s of f.scripts) {
      if (OWN_SCRIPT.test(s.sourceURL)) continue
      const a = toAttribution(s)
      raw.set(a, s.sourceURL)
      defs.forEach(([, from, to], i) => {
        const ms = clip(s.startTime, s.startTime + s.duration, from, to)
        if (ms >= 1) pieces.push({ phase: i, script: a, ms })
      })
    }
    if (f.styleAndLayoutStart) {
      defs.forEach(([, from, to], i) => {
        const ms = clip(f.styleAndLayoutStart, f.startTime + f.duration, from, to)
        if (ms >= 1) pieces.push({ phase: i, label: 'Style, layout and paint', ms })
      })
    }
  }
  const resolved = new Map<ScriptAttribution, ScriptAttribution>()
  const unique = [...new Set(pieces.map((p) => p.script).filter((s): s is ScriptAttribution => !!s))]
  ;(await resolveScripts(unique, raw)).forEach((r, i) => resolved.set(unique[i]!, r))

  return defs.map(([name, from, to], i) => {
    const ms = Math.max(0, Math.round(to - from))
    const parts = pieces
      .filter((p) => p.phase === i && !(p.script && resolved.get(p.script)?.library === QUICKTRACE_LIBRARY))
      .map((p) => {
        const s = p.script && resolved.get(p.script)
        return s
          ? { label: describe(s), ms: Math.round(p.ms), source: s.library ? undefined : s.source, library: s.library }
          : { label: p.label!, ms: Math.round(p.ms) }
      })
      .sort((a, b) => b.ms - a.ms)
    const accounted = parts.reduce((sum, p) => sum + p.ms, 0)
    return { name, ms, parts: parts.slice(0, 4), unattributedMs: Math.max(0, ms - accounted) }
  })
}

function describe(s: ScriptAttribution): string {
  const fn = s.source?.functionName || s.functionName
  if (s.library) return fn ? `${fn} (${s.library})` : s.library
  if (fn) return `${fn}()`
  return s.source?.file ?? (s.invoker || 'a script')
}

function overlaps(frame: LoAFEntry, start: number, end: number): boolean {
  return frame.startTime < end && frame.startTime + frame.duration > start
}

/** LoAF invokers look like `BUTTON#save.onclick`; find that element when it has an id. */
function elementFromInvoker(invoker: string): Element | undefined {
  const id = /^[A-Z][A-Z0-9-]*#([^.\s[]+)\./.exec(invoker)?.[1]
  return (id && document.getElementById(id)) || undefined
}

/** Soft-navigation id on an entry (Chromium with soft navigations), if any. */
export function navIdOf(e: PerformanceEntry): string | number | undefined {
  return (e as { navigationId?: string | number }).navigationId
}

/** The interaction's element: the live node, or the spec's selector when the node is gone. */
function targetOf(e: EventTimingEntry): Element | undefined {
  if (e.target instanceof Element) return e.target
  if (e.target instanceof Node && e.target.parentElement) return e.target.parentElement
  if (e.targetSelector) {
    try {
      return document.querySelector(e.targetSelector) ?? undefined
    } catch {
      return undefined
    }
  }
  return undefined
}

const EVENT_PRIORITY = ['click', 'keydown', 'input', 'pointerup', 'keyup', 'pointerdown', 'mousedown']

/**
 * What the user did, whichever event of the interaction carried the work:
 * keydown/keypress/keyup are one key press, pointerdown/pointerup/click one click.
 */
function gesture(name: string): string {
  if (name.startsWith('key')) return 'keypress'
  if (name === 'click' || name.startsWith('pointer') || name.startsWith('mouse')) return 'click'
  return name
}

function rank(e: EventTimingEntry): number {
  const i = EVENT_PRIORITY.indexOf(e.name)
  return i === -1 ? EVENT_PRIORITY.length : i
}

function scriptKey(s: ScriptAttribution): string {
  return `${s.sourceURL}|${s.functionName}|${s.charPosition}`
}

/**
 * Slow interactions, long animation frames and forced reflows.
 *
 * Event Timing and LoAF entries arrive in separate observer callbacks, so both
 * are buffered and processed together shortly after, which lets an interaction
 * claim the frames it caused instead of reporting them twice.
 */
export function collectFrames(ctx: CollectorContext): () => void {
  const hasLoAF = supports('long-animation-frame')
  trackVisibility()
  const pendingEvents: EventTimingEntry[] = []
  const pendingFrames: LoAFEntry[] = []
  let timer: ReturnType<typeof setTimeout> | undefined

  const schedule = () => {
    timer ??= setTimeout(() => void flush(), 250)
  }

  async function flush() {
    timer = undefined
    const events = pendingEvents.splice(0)
    const frames = pendingFrames.splice(0)
    const claimed = new Set<LoAFEntry>()

    // One report per interaction: keep the longest entry of each interactionId.
    // Durations are rounded to 8ms, so on a tie prefer the event developers
    // actually wrote a handler for (click over pointerdown, keydown over keyup).
    // Name it after the event whose handlers did the work (click, not pointerdown),
    // but keep the longest duration seen across the interaction's events.
    const byInteraction = new Map<number, { entry: EventTimingEntry; duration: number; start: number }>()
    const work = (e: EventTimingEntry) => e.processingEnd - e.processingStart
    for (const e of events) {
      const prev = byInteraction.get(e.interactionId)
      if (!prev) {
        byInteraction.set(e.interactionId, { entry: e, duration: e.duration, start: e.startTime })
        continue
      }
      prev.duration = Math.max(prev.duration, e.duration)
      prev.start = Math.min(prev.start, e.startTime)
      if (work(e) > work(prev.entry) + 1 || (Math.abs(work(e) - work(prev.entry)) <= 1 && rank(e) < rank(prev.entry))) prev.entry = e
    }
    const trace = ctx.sampler && (events.length || frames.length) ? await ctx.sampler.snapshot() : null

    for (const { entry: e, duration, start } of byInteraction.values()) {
      // A hidden page doesn't paint, so its latency would measure the tab switch.
      if (wasHidden(start, start + duration)) continue
      // Count every interaction for the page's INP, even ones we can't attribute.
      routes().recordInteraction(start + duration, duration, navIdOf(e))
      const target = targetOf(e)
      if (target && !isOwnNode(target)) recent.addInteraction({ start, duration, name: e.name, target: new WeakRef(target) })
      if (!target || isOwnNode(target)) continue
      const end = start + duration
      // The frame(s) in which this event was processed, not later queued work.
      const related = frames.filter((f) => overlaps(f, e.processingStart, e.processingEnd + 1))
      related.forEach((f) => claimed.add(f))
      const ref = await withElementSnippet(elementRef(target))
      const scripts = await scriptsOf(related, [e.processingStart, e.processingEnd])
      const phases = await phasesOf(e, start, end, frames.filter((f) => overlaps(f, start, end)))
      const profile = trace ? await hotFrames(trace, start, end) : undefined
      const renders = rendersIn(start, end)
      ctx.store.report(
        {
          fingerprint: `slow-interaction|${gesture(e.name)}|${ref.selector}`,
          kind: 'slow-interaction',
          title: `Slow ${gesture(e.name)} on ${ref.label}`,
          value: Math.round(duration),
          unit: 'ms',
          threshold: ctx.thresholds['slow-interaction'],
          page: routes().routeAt(end, navIdOf(e)),
          element: ref,
          scripts,
          profile: profile?.length ? profile : undefined,
          phases,
          at: { start, end },
          renders: renders.length ? renders : undefined,
          details: {
            event: gesture(e.name),
            inputDelay: Math.round(e.processingStart - start),
            processing: Math.round(e.processingEnd - e.processingStart),
            presentationDelay: Math.max(0, Math.round(end - e.processingEnd)),
          },
        },
        { elements: [new WeakRef(target)] },
      )
    }

    for (const f of frames) {
      await reportForcedReflows(f, trace)
      if (claimed.has(f)) continue
      const scripts = await scriptsOf([f])
      // A frame that only ran Quicktrace's own code is not the app's problem.
      if (f.scripts.length && !scripts.length) continue
      const top = scripts[0]
      const profile = trace ? await hotFrames(trace, f.startTime, f.startTime + f.duration) : []
      // Prefer a named function; anonymous callbacks are named by their file and line.
      const hotApp = profile.find((p) => !p.library && p.functionName !== '(anonymous)') ?? profile.find((p) => !p.library)
      const hotName =
        hotApp && hotApp.functionName !== '(anonymous)'
          ? `${hotApp.functionName}()`
          : hotApp?.source
            ? `${hotApp.source.file.split('/').pop()}:${hotApp.source.line}`
            : undefined
      const where = hotName ?? (top ? describe(top) : 'style and layout work')
      const el = top ? elementFromInvoker(top.invoker) : undefined
      const renders = rendersIn(f.startTime, f.startTime + f.duration)
      const element = el ? await withElementSnippet(elementRef(el)) : undefined
      ctx.store.report({
        fingerprint: `long-frame|${top ? scriptKey(top) : 'render'}`,
        kind: 'long-frame',
        title: `Main thread blocked by ${where}`,
        value: Math.round(f.blockingDuration),
        unit: 'ms',
        threshold: ctx.thresholds['long-frame'],
        page: routes().routeAt(f.startTime + f.duration, navIdOf(f)),
        element,
        scripts,
        profile: profile.length ? profile : undefined,
        renders: renders.length ? renders : undefined,
        at: { start: f.startTime, end: f.startTime + f.duration },
        details: {
          frameDuration: Math.round(f.duration),
          scriptTime: Math.round(f.scripts.reduce((sum, s) => sum + s.duration, 0)),
          styleAndLayout: f.styleAndLayoutStart ? Math.round(f.startTime + f.duration - f.styleAndLayoutStart) : 0,
        },
      }, el ? { elements: [new WeakRef(el)] } : undefined)
    }
  }

  function rendersIn(start: number, end: number) {
    return ctx.renderSources.flatMap((src) => src.rendersBetween(start, end))
  }

  async function reportForcedReflows(frame: LoAFEntry, trace: Awaited<ReturnType<NonNullable<typeof ctx.sampler>['snapshot']>> | null) {
    // The layout-read instrumentation already pinned this one to an exact line.
    const end = frame.startTime + frame.duration
    if (ctx.reflowWindows.some(([a, b]) => a < end && b > frame.startTime)) return
    for (const s of frame.scripts) {
      if (OWN_SCRIPT.test(s.sourceURL)) continue
      const base = toAttribution(s)
      if (base.forcedLayoutDuration < ctx.thresholds['forced-reflow'].needsImprovement) continue
      // Seen one: turn on exact-line capture for the next time it happens.
      ctx.armReflowCapture?.()
      const script = (await resolveScripts([base], new Map([[base, s.sourceURL]])))[0] ?? base
      if (script.library === QUICKTRACE_LIBRARY) continue
      const el = elementFromInvoker(s.invoker)
      const element = el ? await withElementSnippet(elementRef(el)) : undefined
      // The frame data only names the script that was running (often a framework's
      // scheduler). CPU samples and render data from the same moment point at the
      // app code that was actually involved.
      const window: [number, number] = [s.startTime, s.startTime + s.duration]
      const profile = trace ? await hotFrames(trace, window[0], window[1]) : []
      const hotApp = profile.find((p) => !p.library && p.source)
      const renders = rendersIn(window[0], window[1] + 16)
      const callSite = script.source && !script.library
        ? { functionName: script.source.functionName ?? script.functionName, source: script.source }
        : hotApp
          ? { functionName: hotApp.functionName, source: hotApp.source }
          : undefined
      const who = callSite ? `${callSite.functionName}()` : renders[0] ? `<${renders[0].component}> render` : describe(script)
      ctx.store.report({
        fingerprint: `forced-reflow|${scriptKey(base)}|${callSite?.source ? `${callSite.source.file}:${callSite.source.line}` : ''}`,
        kind: 'forced-reflow',
        title: script.library && callSite ? `Forced reflow during ${who} (inside ${script.library})` : `Forced reflow in ${who}`,
        value: script.forcedLayoutDuration,
        unit: 'ms',
        threshold: ctx.thresholds['forced-reflow'],
        page: routes().routeAt(frame.startTime, navIdOf(frame)),
        element,
        callSite,
        scripts: [script],
        profile: profile.length ? profile : undefined,
        renders: renders.length ? renders : undefined,
        at: { start: s.startTime, end: s.startTime + s.duration },
        details: { scriptDuration: base.duration, invoker: base.invoker, ...(script.library ? { runningInside: script.library } : {}) },
      }, el ? { elements: [new WeakRef(el)] } : undefined)
    }
  }

  const observers: PerformanceObserver[] = []

  if (supports('event')) {
    const po = new PerformanceObserver((list) => {
      for (const e of list.getEntries() as EventTimingEntry[]) {
        if (e.interactionId) pendingEvents.push(e)
      }
      schedule()
    })
    // 16ms is the smallest threshold the spec allows; anything higher silently drops
    // interactions and skews INP.
    po.observe({ type: 'event', buffered: true, durationThreshold: 16 } as PerformanceObserverInit)
    observers.push(po)
  }
  if (supports('first-input')) {
    // The very first interaction is reported here even if it predates the observer.
    const po = new PerformanceObserver((list) => {
      for (const e of list.getEntries() as EventTimingEntry[]) if (e.interactionId) pendingEvents.push(e)
      schedule()
    })
    po.observe({ type: 'first-input', buffered: true })
    observers.push(po)
  }

  if (hasLoAF) {
    const po = new PerformanceObserver((list) => {
      const entries = list.getEntries() as LoAFEntry[]
      pendingFrames.push(...entries)
      // Arm exact-line reflow capture right away: reporting waits on CPU samples
      // and source maps, and a repeat (the next dragover) can come before that.
      const limit = ctx.thresholds['forced-reflow'].needsImprovement
      if (entries.some((f) => f.scripts.some((s) => !OWN_SCRIPT.test(s.sourceURL) && toAttribution(s).forcedLayoutDuration >= limit))) ctx.armReflowCapture?.()
      schedule()
    })
    po.observe({ type: 'long-animation-frame', buffered: true })
    observers.push(po)
  }

  return () => {
    observers.forEach((o) => o.disconnect())
    if (timer) clearTimeout(timer)
  }
}
