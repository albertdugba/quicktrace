import type { Issue, IssueKind } from '@quicktrace/protocol'
import { formatValue } from '../format-value'

/** What every per-kind rule gets: the issue a fix leads with, and every issue it resolves. */
export type FixRule<Result> = (primary: Issue, group: Issue[]) => Result

export const CODE_KINDS: IssueKind[] = ['forced-reflow', 'long-frame', 'slow-render', 'slow-interaction']

export const fileOf = (url = '') => url.split('?')[0]!.split('/').pop() || url

/** `Board.arrange()` → `arrange`: the name a developer searches for. */
export const method = (name = '') => name.split('.').pop()!.replace(/\(\)$/, '')

/** `<button> Save` → `Save`: an element label without its tag. */
export const bare = (label = '') => label.replace(/^<[^>]+>\s*/, '')

export const numeric = (issue: Issue, key: string) => Number(issue.details[key] ?? 0)

export const findKind = (group: Issue[], kind: IssueKind) => group.find((issue) => issue.kind === kind)

interface CodeFunction {
  name: string
  file: string
}

const isComponentName = (name: string) => /^[A-Z][\w$]*$/.test(name)

function hottestAppFunction(issue: Issue) {
  const candidates = issue.profile?.filter(
    (frame) => !frame.library && frame.source && frame.selfMs > 0 && frame.functionName !== '(anonymous)',
  )
  return candidates?.sort((left, right) => right.selfMs - left.selfMs)[0]
}

/** The app function an issue is about: its call site, else the hottest app function. */
export function codeFunction(issue: Issue): CodeFunction | undefined {
  const call = issue.callSite

  if (call?.source && call.functionName && !isComponentName(call.functionName)) {
    return { name: call.functionName, file: call.source.file }
  }

  const hot = hottestAppFunction(issue)
  if (hot?.source) return { name: hot.functionName, file: hot.source.file }

  return undefined
}

/** "click", "key" or the raw event name: what a fix's payoff is counted per. */
export function gesture(issue: Issue | undefined): string {
  const eventName = String(issue?.details.event ?? 'click')
  if (eventName.startsWith('key')) return 'key'
  if (eventName === 'click' || eventName.startsWith('pointer')) return 'click'

  return eventName
}

/** 'makes the click on Save take 832ms'. */
export function interactionPhrase(issue: Issue): string {
  const target = issue.element ? ` on ${bare(issue.element.label)}` : ''
  const event = String(issue.details.event ?? 'click')
  return `makes the ${event}${target} take ${formatValue(issue.value, issue.unit)}`
}

export const isFirstRender = (issue: Issue) => issue.details.cause === 'initial' || issue.details.cause === 'mount'
