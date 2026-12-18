import type { Issue } from '@quicktrace/protocol'
import { formatValue } from '../format-value'
import { type Finding, factsOf, hotLines, renderLines } from './shared'

const count = (value: number) => value.toLocaleString('en-US')

// The last step of a selector names the element; the full path is in the issue's element data.
const lastStep = (selector: string) => selector.split('>').pop()!.trim()

export function diagnoseForcedReflow(issue: Issue): Finding[] {
  const { d: details, num: numeric, at, hotApp } = factsOf(issue)
  const lines: Finding[] = []
  const reads = numeric('layoutReads')

  if (reads) {
    lines.push(
      `**${count(reads)} layout read${reads === 1 ? '' : 's'}** via \`${details.readVia}\`${issue.callSite ? ` in \`${issue.callSite.functionName || 'anonymous'}()\`${at(issue.callSite.source)}` : ''}, averaging ${details.avgReadMs}ms each: **${formatValue(issue.value, 'ms')}** of synchronous layout in total.`,
    )
    if (reads > 1)
      lines.push(
        `Each read came after a DOM or style change, so the browser recalculated layout ${count(reads)} times instead of once. That pattern is layout thrashing.`,
      )
    if (issue.element)
      lines.push(
        `The element being measured was \`${lastStep(issue.element.selector)}\`${issue.element.component ? ` inside \`<${issue.element.component}>\`` : ''}.`,
      )
  } else {
    const library = details.runningInside as string | undefined
    lines.push(
      `**${formatValue(issue.value, 'ms')}** of layout was forced while ${library ? `\`${library}\` was running` : 'a script was running'}${details.invoker ? ` (\`${details.invoker}\`)` : ''}.`,
    )
    if (library)
      lines.push(
        `That's the framework doing work your code asked for: something read layout during a render, an effect or a callback it ran.`,
      )
    if (issue.callSite)
      lines.push(
        `Your code running at the time: \`${issue.callSite.functionName}()\`${at(issue.callSite.source)}. Look there for reads of \`offsetWidth\`, \`getBoundingClientRect()\`, \`scrollTop\` or \`getComputedStyle()\` after a DOM change.`,
      )
    lines.push(...hotLines(hotApp.filter((frame) => frame.functionName !== issue.callSite?.functionName)))
    lines.push(...renderLines(issue.renders))
    if (!issue.callSite && !hotApp.length)
      lines.push(
        'No app code was sampled in that moment. Check `useLayoutEffect` hooks and ref callbacks in the components above: they run inside the framework and often measure layout.',
      )
  }

  return lines
}
