import type { Issue } from '@quicktrace/protocol'
import { formatValue } from '../format-value'
import { type Finding, factsOf, short } from './shared'

export function diagnoseLayoutShift(issue: Issue): Finding[] {
  const { num: numeric } = factsOf(issue)
  const lines: Finding[] = []
  const moved = numeric('movedElements')
  const verticalMove = numeric('verticalMovePx')

  lines.push(
    `${issue.element ? `\`${issue.element.selector}\`` : 'Content'}${issue.element?.component ? ` in \`<${issue.element.component}>\`` : ''} moved **${Math.abs(verticalMove)}px ${verticalMove >= 0 ? 'down' : 'up'}**${moved > 1 ? `, along with ${moved - 1} other element${moved > 2 ? 's' : ''}` : ''}, ${numeric('atMs')}ms after the page started loading.`,
  )
  if (issue.culprit) {
    const culprit = issue.culprit
    lines.push(
      `The cause: ${culprit.component ? `\`<${culprit.component}>\` (\`${culprit.selector}\`)` : `\`${culprit.selector}\``}${culprit.source ? ` at \`${short(culprit.source.file)}:${culprit.source.line}\`` : ''} was inserted above it just before the shift, with no space reserved for it.`,
    )
  } else if (verticalMove > 0)
    lines.push('Something above it changed size or was inserted after it had already been painted.')

  return lines
}

export function diagnoseSlowLcp(issue: Issue): Finding[] {
  const { d: details, num: numeric } = factsOf(issue)
  const lines: Finding[] = []

  lines.push(
    `The largest element${issue.element ? ` (\`${issue.element.selector}\`)` : ''} finished painting at **${formatValue(issue.value, 'ms')}**.`,
  )
  if (numeric('ttfb')) lines.push(`The server took ${numeric('ttfb')}ms to send the first byte.`)
  if (details.isImage && numeric('resourceLoad'))
    lines.push(
      `Downloading its image took ${numeric('resourceLoad')}ms${issue.resourceURL ? ` (\`${issue.resourceURL}\`)` : ''}.`,
    )

  return lines
}

export function diagnoseHeavyResource(issue: Issue): Finding[] {
  const { num: numeric } = factsOf(issue)
  const lines: Finding[] = []

  lines.push(
    `\`${issue.resourceURL}\` is **${formatValue(issue.value, 'bytes')}** and took ${numeric('loadMs')}ms to download.`,
  )
  if (numeric('decodedSize') && numeric('transferSize') && numeric('decodedSize') > numeric('transferSize') * 1.5) {
    lines.push(
      `It was compressed on the wire (${formatValue(numeric('transferSize'), 'bytes')} transferred, ${formatValue(numeric('decodedSize'), 'bytes')} decoded).`,
    )
  }
  if (issue.element)
    lines.push(
      `It's used by \`${issue.element.selector}\`${issue.element.source ? ` at \`${short(issue.element.source.file)}:${issue.element.source.line}\`` : ''}.`,
    )

  return lines
}

export function diagnoseOversizedImage(issue: Issue): Finding[] {
  const { d: details, num: numeric } = factsOf(issue)
  const lines: Finding[] = []

  lines.push(
    `The image is **${details.naturalSize}** but displayed at **${details.displayedSize}**${numeric('devicePixelRatio') > 1 ? ` on a ${details.devicePixelRatio}× screen` : ''}: ${issue.value}× more pixels than needed${numeric('bytes') ? `, ${formatValue(numeric('bytes'), 'bytes')} downloaded` : ''}.`,
  )
  lines.push(`A **${details.suggestedWidth}px-wide** version would look identical here.`)
  if (issue.element?.source)
    lines.push(`It's rendered at \`${short(issue.element.source.file)}:${issue.element.source.line}\`.`)

  return lines
}

export function diagnoseRenderBlocking(issue: Issue): Finding[] {
  const { num: numeric } = factsOf(issue)
  const lines: Finding[] = []

  lines.push(
    `\`${issue.resourceURL}\` held back the first paint for **${issue.value}ms**${numeric('bytes') >= 1024 ? ` (${formatValue(numeric('bytes'), 'bytes')})` : ''}. Nothing could be shown until it finished loading.`,
  )

  return lines
}
