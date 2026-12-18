import type { AnyFunction } from '../../stack'
import { captureStack, firstAppFrame, isIgnoredURL, type RawFrame } from '../../stack'

/** One synchronous layout read the wrappers caught. */
export interface ReflowRead {
  api: string
  target: unknown
  duration: number
  wrapper: AnyFunction
}

/** Every slow read from one line of code within the current task. */
export interface CallSite {
  key: string
  frames: RawFrame[]
  totalMs: number
  reads: number
  apis: Map<string, number>
  targets: Map<Element, number>
  startedAt: number
}

const increment = <Key>(counts: Map<Key, number>, key: Key) => counts.set(key, (counts.get(key) ?? 0) + 1)

/** `file.js:12:4` for the first app frame, or undefined when only dev tools were reading layout. */
function siteKey(frames: RawFrame[]): string | undefined {
  const top = firstAppFrame(frames) ?? frames.find((frame) => !isIgnoredURL(frame.url))
  return top ? `${top.url.split('?')[0]}:${top.line}:${top.column}` : undefined
}

function newSite(key: string, frames: RawFrame[], duration: number): CallSite {
  return {
    key,
    frames,
    totalMs: 0,
    reads: 0,
    apis: new Map(),
    targets: new Map(),
    startedAt: performance.now() - duration,
  }
}

/** Adds one read to the call site it came from, creating the site on its first read. */
export function addRead(sites: Map<string, CallSite>, { api, target, duration, wrapper }: ReflowRead): boolean {
  const frames = captureStack(wrapper)
  const key = siteKey(frames)
  if (!key) return false

  const site = sites.get(key) ?? newSite(key, frames, duration)

  sites.set(key, site)

  site.totalMs += duration
  site.reads++
  increment(site.apis, api)
  if (target instanceof Element) increment(site.targets, target)

  return true
}

const byCountDescending = <Key>(counts: Map<Key, number>) =>
  [...counts.entries()].sort((left, right) => right[1] - left[1]).map(([key]) => key)

/** The element read most often at this site. */
export const mostReadTarget = (site: CallSite) => byCountDescending(site.targets)[0]

/** The layout APIs used at this site, most used first. */
export const apisByUse = (site: CallSite) => byCountDescending(site.apis)
