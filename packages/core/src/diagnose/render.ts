import type { Issue } from '@quicktrace/protocol'
import { type Finding, factsOf, hotLines, renderLines, short } from './shared'

export function diagnoseSlowRender(issue: Issue): Finding[] {
  const { d: details, num: numeric } = factsOf(issue)
  const lines: Finding[] = []
  const renders = issue.renders ?? []
  const cause = renders.find((render) => render.isTrigger)
  const heaviest = [...renders]
    .filter((render) => render !== cause)
    .sort((left, right) => right.selfMs - left.selfMs)[0]
  const where = issue.callSite?.source
    ? ` (\`${short(issue.callSite.source.file)}:${issue.callSite.source.line}\`)`
    : ''
  const name = cause?.component ?? issue.callSite?.functionName
  const what = renderDescription(String(details.cause ?? ''), name, where)

  lines.push(`${what} **${numeric('componentsRendered').toLocaleString()} components** in **${issue.value}ms**.`)
  if (heaviest)
    lines.push(
      `The costliest part was \`<${heaviest.component}>\`${heaviest.count > 1 ? ` ×${heaviest.count.toLocaleString()}` : ''}: ${heaviest.selfMs}ms${heaviest.source ? `, defined at \`${short(heaviest.source.file)}:${heaviest.source.line}\`` : ''}.`,
    )
  if (details.cascading)
    lines.push(
      'This was a **cascading update**: it rendered in the same task as the previous one (a state update in `useLayoutEffect`, a ref callback or `componentDidMount`), so the browser waited for both before painting.',
    )
  if (details.priority === 'user-blocking' || details.priority === 'immediate')
    lines.push(
      `React ran it at **${details.priority}** priority, so it blocked input until it finished. Wrapping it in \`startTransition\` would let React interrupt it.`,
    )
  if (heaviest?.compiled)
    lines.push(
      `\`<${heaviest.component}>\` is compiled by React Compiler, so it's already memoised: the cost is its own work or a prop that changes every render, not missing \`memo\`.`,
    )
  const wasted = numeric('rerenderedOnlyBecauseParent')

  if (wasted)
    lines.push(
      `**${wasted.toLocaleString()} components re-rendered only because their parent did**: their props, state and context didn't change. Those renders can be skipped.`,
    )

  return lines
}

export function diagnoseLongFrame(issue: Issue): Finding[] {
  const { num: numeric, hotApp } = factsOf(issue)
  const lines: Finding[] = []

  lines.push(
    `The main thread was busy for **${numeric('frameDuration')}ms** in one frame (${issue.value}ms over the 50ms budget): ${numeric('scriptTime')}ms running scripts${numeric('styleAndLayout') ? `, ${numeric('styleAndLayout')}ms on style and layout` : ''}.`,
  )
  lines.push(...hotLines(hotApp))
  lines.push(...renderLines(issue.renders))

  return lines
}

function renderDescription(cause: string, name: string | undefined, where: string): string {
  if (cause === 'initial') return `The first render${name ? ` of \`<${name}>\`` : ''}${where} mounted`
  if (cause === 'mount') return `Mounting${name ? ` \`<${name}>\`` : ''}${where} rendered`
  if (name) return `A state change in \`<${name}>\`${where} re-rendered`

  return 'One update rendered'
}
