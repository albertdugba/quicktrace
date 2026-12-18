import type { Issue } from '@quicktrace/protocol'
import { type Finding, factsOf, hotLines, renderLines, short } from './shared'

export function diagnoseSlowInteraction(issue: Issue): Finding[] {
  const { d: details, num: numeric, hotApp } = factsOf(issue)
  const lines: Finding[] = []
  const total = issue.value
  const parts: Array<[string, number]> = [
    ['input delay', numeric('inputDelay')],
    ['processing', numeric('processing')],
    ['presentation', numeric('presentationDelay')],
  ]
  const [name, duration] = [...parts].sort((left, right) => right[1] - left[1])[0]!
  const share = Math.round((duration / Math.max(total, 1)) * 100)

  lines.push(
    `The ${details.event ?? 'interaction'} on ${issue.element ? `\`${issue.element.selector}\`` : 'the page'} took **${total}ms** before the next frame: input delay ${numeric('inputDelay')}ms, processing ${numeric('processing')}ms, presentation ${numeric('presentationDelay')}ms.`,
  )
  if (name === 'processing')
    lines.push(`**Processing is ${share}% of it**: the event handlers themselves are the bottleneck.`)
  if (name === 'input delay')
    lines.push(
      `**Input delay is ${share}% of it**: the main thread was already busy when the ${details.event ?? 'event'} arrived, so the handler had to wait.`,
    )
  if (name === 'presentation')
    lines.push(
      `**Presentation is ${share}% of it**: the handler was quick, but rendering the update afterwards was slow (large DOM changes, style or layout).`,
    )
  const phase = issue.phases?.find((candidate) => candidate.name.toLowerCase() === name)

  if (phase && (phase.parts.length || phase.unattributedMs)) {
    lines.push({
      text: `What filled the ${phase.name.toLowerCase()} (${phase.ms}ms):`,
      items: [
        ...phase.parts.map(formatPhasePart),
        ...(phase.unattributedMs >= 5
          ? [`Not accounted for · **${phase.unattributedMs}ms** (browser work or scripts too short to be recorded)`]
          : []),
      ],
    })
  }
  lines.push(...hotLines(hotApp))
  lines.push(...renderLines(issue.renders))

  return lines
}

function formatPhasePart(part: NonNullable<Issue['phases']>[number]['parts'][number]): string {
  let source = ''
  if (part.source) source = ` · \`${short(part.source.file)}:${part.source.line}\``
  else if (part.library) source = ` · ${part.library}`
  return `${part.label} · **${part.ms}ms**${source}`
}
