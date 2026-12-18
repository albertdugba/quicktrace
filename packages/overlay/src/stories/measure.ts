import type { Issue } from '@quicktrace/core'

export const FRAME_MS = 1000 / 60

export const fileOf = (url = '') => url.split('?')[0]!.split('/').pop() || url

export const numeric = (issue: Issue, key: string) => Number(issue.details[key] ?? 0)

export const formatDuration = (value: number) =>
  value >= 1000 ? `${(value / 1000).toFixed(1)}s` : `${Math.round(value)}ms`

/** The function the issue is about: call site, else the hottest app function. */
export function culpritFunction(issue: Issue): string | undefined {
  const functionName =
    issue.callSite?.functionName ||
    issue.profile?.find((frame) => !frame.library && frame.functionName !== '(anonymous)')?.functionName
  if (!functionName) return undefined
  return /^[A-Z]/.test(functionName) ? `<${functionName}>` : `${functionName}()`
}
