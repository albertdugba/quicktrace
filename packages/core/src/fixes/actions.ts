import type { Issue, IssueKind } from '@quicktrace/protocol'
import { bare, codeFunction, type FixRule, fileOf, findKind, gesture, isFirstRender, method } from './shared'

/** `` `arrange()` `` for the app function the issue is about, when there is one. */
function functionCode(issue: Issue): string | undefined {
  const appFunction = codeFunction(issue)
  return appFunction ? `\`${method(appFunction.name)}()\`` : undefined
}

const forFunction =
  (withFunction: (code: string) => string, otherwise: string): FixRule<string> =>
  (primary) => {
    const code = functionCode(primary)
    return code ? withFunction(code) : otherwise
  }

function slowRenderAction(primary: Issue): string {
  const trigger = primary.renders?.find((render) => render.isTrigger)?.component
  const widest = [...(primary.renders ?? [])].sort((left, right) => right.count - left.count)[0]
  const isWide = !!widest && widest.count > 1

  if (isFirstRender(primary)) {
    return isWide
      ? `Render fewer \`<${widest.component}>\` up front`
      : `Make \`<${trigger ?? primary.component ?? 'component'}>\` mount faster`
  }

  if (/took .* to re-render/.test(primary.title)) {
    const slowComponent = /<([^>]+)>/.exec(primary.title)?.[1]
    return `Make \`<${slowComponent}>\` cheaper to render`
  }

  return isWide
    ? `Stop re-rendering ${widest.count.toLocaleString()} × \`<${widest.component}>\``
    : `Make \`<${trigger ?? 'component'}>\` render less`
}

function slowInteractionAction(primary: Issue): string {
  const code = functionCode(primary)
  if (code) return `Speed up ${code}`

  const kind = gesture(primary) === 'key' ? 'typing' : gesture(primary)

  return `Make the ${kind} on ${bare(primary.element?.label) || 'the page'} respond faster`
}

const HEAVY_FILE_ACTIONS: Record<string, (file: string) => string> = {
  script: (file) => `Split or lazy-load ${file}`,
  font: (file) => `Subset ${file}`,
}

function heavyResourceAction(primary: Issue, group: Issue[]): string {
  const file = `\`${fileOf(primary.resourceURL)}\``
  const type = String(primary.details.type ?? '')
  if (type === 'image') return findKind(group, 'oversized-image') ? `Resize and compress ${file}` : `Compress ${file}`

  return HEAVY_FILE_ACTIONS[type]?.(file) ?? `Shrink ${file}`
}

function layoutShiftAction(primary: Issue): string {
  if (primary.culprit) return `Reserve space for \`${bare(primary.culprit.label)}\``
  return `Reserve space above \`${bare(primary.element?.label) || 'the content'}\``
}

/** What to do, per kind of root cause: "Batch the layout reads in `arrange()`". */
export const ACTIONS: Record<IssueKind, FixRule<string>> = {
  'forced-reflow': forFunction((code) => `Batch the layout reads in ${code}`, 'Batch layout reads and writes'),
  'long-frame': forFunction((code) => `Break up the work in ${code}`, 'Break up the long task'),
  'slow-render': slowRenderAction,
  'slow-interaction': slowInteractionAction,
  'heavy-resource': heavyResourceAction,
  'oversized-image': (primary, group) =>
    group.length > 1
      ? `Serve ${group.length} images at their display size`
      : `Serve \`${fileOf(primary.resourceURL)}\` at its display size`,
  'layout-shift': layoutShiftAction,
  'slow-lcp': (primary) => `Show \`${bare(primary.element?.label) || 'the main content'}\` sooner`,
  'render-blocking': (primary) => `Stop \`${fileOf(primary.resourceURL)}\` blocking the first paint`,
}
