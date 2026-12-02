import type { Issue } from '@quicktrace/core'

export const FRAME_MS = 1000 / 60

export const fileOf = (url = '') => url.split('?')[0]!.split('/').pop() || url

export const num = (issue: Issue, key: string) => Number(issue.details[key] ?? 0)

export const ms = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}s` : `${Math.round(v)}ms`)

/** The function the issue is about: call site, else the hottest app function. */
export function culpritFn(issue: Issue): string | undefined {
  const fn =
    issue.callSite?.functionName ||
    issue.profile?.find((p) => !p.library && p.functionName !== '(anonymous)')?.functionName
  return fn && !/^[A-Z]/.test(fn) ? `${fn}()` : fn ? `<${fn}>` : undefined
}
