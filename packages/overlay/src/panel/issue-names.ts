import { EXPLAIN, type Issue, type IssueKind, primaryLocation } from '@quicktrace/core'
import { shortFile } from '../actions'

/** The last path segment of a URL, without its query: `hero.png`. */
export const fileName = (url: string) => url.split('?')[0]!.split('/').pop() || url

/** `button "Save"` → `Save`: the label's quoted text, when it has one. */
const unquote = (label: string) => label.replace(/^\w+\s+"(.*)"$/, '$1')

const isComponentName = (name: string) => /^[A-Z][\w$]*$/.test(name)

/** The app function that did the work: the call site, else the hottest app frame with a name. */
function appFunctionOf(issue: Issue): string | undefined {
  const hotFrame = issue.profile?.find((frame) => !frame.library && frame.functionName !== '(anonymous)')
  return issue.callSite?.functionName || hotFrame?.functionName
}

/** The component the issue is about: the one whose update triggered it, else the element's. */
function componentOf(issue: Issue): string | undefined {
  const trigger = issue.renders?.find((render) => render.isTrigger)?.component
  return trigger ?? issue.element?.component ?? issue.component
}

const resourceName = (issue: Issue) => fileName(issue.resourceURL ?? '')

const componentTag = (issue: Issue, fallback: string) => {
  const component = componentOf(issue)
  return component ? `<${component}>` : fallback
}

/**
 * `<Board>` for a component, `Board.arrange()` for a method, `crunch()` for a function. When only library code ran,
 * the component that set it off says more than the library's name: React's work is always "react-dom".
 */
function codeName(issue: Issue): string {
  const functionName = appFunctionOf(issue)
  if (functionName) return isComponentName(functionName) ? `<${functionName}>` : `${functionName}()`

  const component = componentOf(issue)
  if (component) return `<${component}>`

  const library = issue.scripts?.find((script) => script.library)?.library
  if (library) return `inside ${library}`

  return issue.element?.label ?? 'script'
}

function interactionName(issue: Issue): string {
  const event = issue.details.event

  if (!issue.element) return String(event ?? 'interaction')

  const label = unquote(issue.element.label.replace(/^<[^>]+>\s*/, ''))

  return `${event ?? 'click'} ${label}`
}

const TREE_NAMES: Record<IssueKind, (issue: Issue) => string> = {
  'slow-interaction': interactionName,
  'slow-render': (issue) => componentTag(issue, EXPLAIN[issue.kind].label),
  'layout-shift': (issue) => componentTag(issue, EXPLAIN[issue.kind].label),
  'forced-reflow': codeName,
  'long-frame': codeName,
  'slow-lcp': (issue) => issue.element?.label ?? 'largest paint',
  'heavy-resource': resourceName,
  'oversized-image': resourceName,
  'render-blocking': resourceName,
}

/** The name a row leads with: the function, component or file the issue is about. */
export function treeName(issue: Issue): string {
  return TREE_NAMES[issue.kind](issue)
}

const withFunction = (title: string) => (issue: Issue) => {
  const functionName = appFunctionOf(issue)
  return functionName ? `${title} · ${functionName}()` : title
}

const withComponent = (title: string) => (issue: Issue) => {
  const component = componentOf(issue)
  return component ? `${title} · <${component}>` : title
}

const fileType = (issue: Issue) => issue.details.type ?? 'file'

const SHORT_TITLES: Record<IssueKind, (issue: Issue) => string> = {
  'slow-interaction': (issue) => {
    const target = issue.element ? ` · ${unquote(issue.element.label)}` : ''
    return `Slow ${issue.details.event ?? 'interaction'}${target}`
  },
  'slow-render': withComponent('Slow render'),
  'forced-reflow': withFunction('Forced reflow'),
  'long-frame': withFunction('Long task'),
  'layout-shift': withComponent('Layout shift'),
  'slow-lcp': () => 'Slow largest paint',
  'heavy-resource': (issue) => `Heavy ${fileType(issue)} · ${resourceName(issue)}`,
  'oversized-image': (issue) => `Oversized image · ${resourceName(issue)}`,
  'render-blocking': (issue) => `Render-blocking ${fileType(issue)} · ${resourceName(issue)}`,
}

/** A short, scannable name for the list. The full title lives in the detail view. */
export function shortTitle(issue: Issue): string {
  return SHORT_TITLES[issue.kind](issue)
}

/** The app component an issue belongs to, however it was attributed. */
export function ownerOf(issue: Issue): string | undefined {
  const functionName = issue.callSite?.functionName
  const componentFunction = functionName && /^[A-Z]/.test(functionName) ? functionName : undefined
  return componentOf(issue) ?? componentFunction
}

/** The component the "Where" location belongs to: the call site's when it is one, else the element's. */
export function whereComponent(issue: Issue): string | undefined {
  const functionName = issue.callSite?.functionName
  if (functionName && /^[A-Z]/.test(functionName)) return functionName
  return issue.element?.component ?? issue.component
}

/** `file.tsx:12` when the issue has a code location, else the resource, element or kind. */
export function whereOf(issue: Issue): string {
  const location = primaryLocation(issue)
  if (location) return `${shortFile(location.file)}:${location.line}`
  return issue.resourceURL ?? issue.element?.selector ?? EXPLAIN[issue.kind].label
}
