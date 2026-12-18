import type { ScriptAttribution } from '@quicktrace/protocol'
import { cleanURL } from '../../dom'
import type { LoAFEntry, LoAFScript } from '../../loaf'
import { QUICKTRACE_LIBRARY, resolveScripts } from '../../sourcemap'
import { isIgnoredURL } from '../../stack'

const MAX_SCRIPTS = 8
// Script start times are rounded; allow a millisecond either side of the window.
const WINDOW_SLACK_MS = 1

/** Scripts from Quicktrace itself or other dev tools are never blamed. */
export const isOwnScript = (script: LoAFScript) => isIgnoredURL(script.sourceURL)

/** Style and layout time a script forced, preferring the split fields where the browser has them. */
export function forcedLayoutMs(script: LoAFScript): number {
  const hasSplit = script.forcedStyleDuration !== undefined || script.forcedLayoutDuration !== undefined
  return hasSplit
    ? (script.forcedStyleDuration ?? 0) + (script.forcedLayoutDuration ?? 0)
    : script.forcedStyleAndLayoutDuration
}

export function toAttribution(script: LoAFScript): ScriptAttribution {
  return {
    invoker: script.invoker,
    invokerType: script.invokerType,
    sourceURL: script.sourceURL ? cleanURL(script.sourceURL) : '',
    functionName: script.sourceFunctionName,
    charPosition: script.sourceCharPosition,
    line: script.sourceLine || undefined,
    column: script.sourceColumn || undefined,
    duration: Math.round(script.duration),
    forcedLayoutDuration: Math.round(forcedLayoutMs(script)),
  }
}

/** App scripts first (longest first), then library code; resolved to original sources. */
export async function scriptsOf(frames: LoAFEntry[], window?: [number, number]): Promise<ScriptAttribution[]> {
  const rawURLs = new Map<ScriptAttribution, string>()
  const scripts = frames
    .flatMap((frame) => frame.scripts)
    .filter((script) => !isOwnScript(script))
    // For an interaction, only scripts that started while it was being processed.
    .filter((script) => !window || startedWithin(script, window))
    .map((script) => {
      const attribution = toAttribution(script)
      rawURLs.set(attribution, script.sourceURL)
      return attribution
    })
    .sort((left, right) => right.duration - left.duration)
    .slice(0, MAX_SCRIPTS)

  const resolved = (await resolveScripts(scripts, rawURLs)).filter((script) => script.library !== QUICKTRACE_LIBRARY)

  return resolved.sort(
    (left, right) => Number(!!left.library) - Number(!!right.library) || right.duration - left.duration,
  )
}

function startedWithin(script: LoAFScript, [from, to]: [number, number]): boolean {
  return script.startTime >= from - WINDOW_SLACK_MS && script.startTime <= to + WINDOW_SLACK_MS
}

/** A human name for a script: its function, else its library, file or invoker. */
export function describeScript(script: ScriptAttribution): string {
  const functionName = script.source?.functionName || script.functionName

  if (script.library) return functionName ? `${functionName} (${script.library})` : script.library
  if (functionName) return `${functionName}()`

  return script.source?.file ?? (script.invoker || 'a script')
}

export const scriptKey = (script: ScriptAttribution) =>
  `${script.sourceURL}|${script.functionName}|${script.charPosition}`

/** LoAF invokers look like `BUTTON#save.onclick`; find that element when it has an id. */
export function elementFromInvoker(invoker: string): Element | undefined {
  const id = /^[A-Z][A-Z0-9-]*#([^.\s[]+)\./.exec(invoker)?.[1]
  return (id && document.getElementById(id)) || undefined
}

export function overlaps(frame: LoAFEntry, start: number, end: number): boolean {
  return frame.startTime < end && frame.startTime + frame.duration > start
}
