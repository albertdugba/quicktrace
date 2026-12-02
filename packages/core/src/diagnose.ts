import type { HotFrame, Issue, RenderSummary, SourceLocation } from '@quicktrace/protocol'
import { formatValue } from './format-value'

/**
 * Plain-language findings for one issue, built only from what was measured:
 * which code, how much time, which part of the work, which elements. These are
 * the specifics; the generic advice in EXPLAIN comes after them.
 *
 * Code and identifiers are wrapped in backticks so the panel can style them
 * and the AI prompt keeps them as code.
 */
/** A finding is a sentence, or a short heading with one row per item. */
export type Finding = string | { text: string; items: string[] }

export function diagnose(issue: Issue): Finding[] {
  const d = issue.details
  const num = (k: string) => (typeof d[k] === 'number' ? (d[k] as number) : 0)
  const at = (loc?: SourceLocation) => (loc ? ` (\`${short(loc.file)}:${loc.line}\`)` : '')
  const hotApp = issue.profile?.filter((p) => !p.library) ?? []
  const lines: Finding[] = []

  switch (issue.kind) {
    case 'slow-interaction': {
      const total = issue.value
      const parts: Array<[string, number]> = [
        ['input delay', num('inputDelay')],
        ['processing', num('processing')],
        ['presentation', num('presentationDelay')],
      ]
      const [name, ms] = [...parts].sort((a, b) => b[1] - a[1])[0]!
      const share = Math.round((ms / Math.max(total, 1)) * 100)
      lines.push(
        `The ${d.event ?? 'interaction'} on ${issue.element ? `\`${issue.element.selector}\`` : 'the page'} took **${total}ms** before the next frame: input delay ${num('inputDelay')}ms, processing ${num('processing')}ms, presentation ${num('presentationDelay')}ms.`,
      )
      if (name === 'processing')
        lines.push(`**Processing is ${share}% of it**: the event handlers themselves are the bottleneck.`)
      if (name === 'input delay')
        lines.push(
          `**Input delay is ${share}% of it**: the main thread was already busy when the ${d.event ?? 'event'} arrived, so the handler had to wait.`,
        )
      if (name === 'presentation')
        lines.push(
          `**Presentation is ${share}% of it**: the handler was quick, but rendering the update afterwards was slow (large DOM changes, style or layout).`,
        )
      const phase = issue.phases?.find((p) => p.name.toLowerCase() === name)
      if (phase && (phase.parts.length || phase.unattributedMs)) {
        lines.push({
          text: `What filled the ${phase.name.toLowerCase()} (${phase.ms}ms):`,
          items: [
            ...phase.parts.map(
              (p) =>
                `${p.label} · **${p.ms}ms**${p.source ? ` · \`${short(p.source.file)}:${p.source.line}\`` : p.library ? ` · ${p.library}` : ''}`,
            ),
            ...(phase.unattributedMs >= 5
              ? [`Not accounted for · **${phase.unattributedMs}ms** (browser work or scripts too short to be recorded)`]
              : []),
          ],
        })
      }
      lines.push(...hotLines(hotApp))
      lines.push(...renderLines(issue.renders))
      break
    }
    case 'forced-reflow': {
      const reads = num('layoutReads')
      if (reads) {
        lines.push(
          `**${reads} layout read${reads === 1 ? '' : 's'}** via \`${d.readVia}\`${issue.callSite ? ` in \`${issue.callSite.functionName || 'anonymous'}()\`${at(issue.callSite.source)}` : ''}, averaging ${d.avgReadMs}ms each: **${issue.value}ms** of synchronous layout in total.`,
        )
        if (reads > 1)
          lines.push(
            `Each read came after a DOM or style change, so the browser recalculated layout ${reads} times instead of once. That pattern is layout thrashing.`,
          )
        if (issue.element)
          lines.push(
            `The element being measured was \`${issue.element.selector}\`${issue.element.component ? ` inside \`<${issue.element.component}>\`` : ''}.`,
          )
      } else {
        const lib = d.runningInside as string | undefined
        lines.push(
          `**${issue.value}ms** of layout was forced while ${lib ? `\`${lib}\` was running` : 'a script was running'}${d.invoker ? ` (\`${d.invoker}\`)` : ''}.`,
        )
        if (lib)
          lines.push(
            `That's the framework doing work your code asked for: something read layout during a render, an effect or a callback it ran.`,
          )
        if (issue.callSite)
          lines.push(
            `Your code running at the time: \`${issue.callSite.functionName}()\`${at(issue.callSite.source)}. Look there for reads of \`offsetWidth\`, \`getBoundingClientRect()\`, \`scrollTop\` or \`getComputedStyle()\` after a DOM change.`,
          )
        lines.push(...hotLines(hotApp.filter((p) => p.functionName !== issue.callSite?.functionName)))
        lines.push(...renderLines(issue.renders))
        if (!issue.callSite && !hotApp.length)
          lines.push(
            'No app code was sampled in that moment. Check `useLayoutEffect` hooks and ref callbacks in the components above: they run inside the framework and often measure layout.',
          )
      }
      break
    }
    case 'long-frame': {
      lines.push(
        `The main thread was busy for **${num('frameDuration')}ms** in one frame (${issue.value}ms over the 50ms budget): ${num('scriptTime')}ms running scripts${num('styleAndLayout') ? `, ${num('styleAndLayout')}ms on style and layout` : ''}.`,
      )
      lines.push(...hotLines(hotApp))
      lines.push(...renderLines(issue.renders))
      break
    }
    case 'slow-render': {
      const renders = issue.renders ?? []
      const cause = renders.find((r) => r.isTrigger)
      const heaviest = [...renders].filter((r) => r !== cause).sort((a, b) => b.selfMs - a.selfMs)[0]
      const where = issue.callSite?.source
        ? ` (\`${short(issue.callSite.source.file)}:${issue.callSite.source.line}\`)`
        : ''
      const name = cause?.component ?? issue.callSite?.functionName
      const what =
        d.cause === 'initial'
          ? `The first render${name ? ` of \`<${name}>\`` : ''}${where} mounted`
          : d.cause === 'mount'
            ? `Mounting${name ? ` \`<${name}>\`` : ''}${where} rendered`
            : name
              ? `A state change in \`<${name}>\`${where} re-rendered`
              : 'One update rendered'
      lines.push(`${what} **${num('componentsRendered').toLocaleString()} components** in **${issue.value}ms**.`)
      if (heaviest)
        lines.push(
          `The costliest part was \`<${heaviest.component}>\`${heaviest.count > 1 ? ` ×${heaviest.count.toLocaleString()}` : ''}: ${heaviest.selfMs}ms${heaviest.source ? `, defined at \`${short(heaviest.source.file)}:${heaviest.source.line}\`` : ''}.`,
        )
      if (d.cascading)
        lines.push(
          'This was a **cascading update**: it rendered in the same task as the previous one (a state update in `useLayoutEffect`, a ref callback or `componentDidMount`), so the browser waited for both before painting.',
        )
      if (d.priority === 'user-blocking' || d.priority === 'immediate')
        lines.push(
          `React ran it at **${d.priority}** priority, so it blocked input until it finished. Wrapping it in \`startTransition\` would let React interrupt it.`,
        )
      if (heaviest?.compiled)
        lines.push(
          `\`<${heaviest.component}>\` is compiled by React Compiler, so it's already memoised: the cost is its own work or a prop that changes every render, not missing \`memo\`.`,
        )
      const wasted = num('rerenderedOnlyBecauseParent')
      if (wasted)
        lines.push(
          `**${wasted.toLocaleString()} components re-rendered only because their parent did**: their props, state and context didn't change. Those renders can be skipped.`,
        )
      break
    }
    case 'layout-shift': {
      const moved = num('movedElements')
      const dy = num('verticalMovePx')
      lines.push(
        `${issue.element ? `\`${issue.element.selector}\`` : 'Content'}${issue.element?.component ? ` in \`<${issue.element.component}>\`` : ''} moved **${Math.abs(dy)}px ${dy >= 0 ? 'down' : 'up'}**${moved > 1 ? `, along with ${moved - 1} other element${moved > 2 ? 's' : ''}` : ''}, ${num('atMs')}ms after the page started loading.`,
      )
      if (issue.culprit) {
        const c = issue.culprit
        lines.push(
          `The cause: ${c.component ? `\`<${c.component}>\` (\`${c.selector}\`)` : `\`${c.selector}\``}${c.source ? ` at \`${short(c.source.file)}:${c.source.line}\`` : ''} was inserted above it just before the shift, with no space reserved for it.`,
        )
      } else if (dy > 0)
        lines.push('Something above it changed size or was inserted after it had already been painted.')
      break
    }
    case 'slow-lcp': {
      lines.push(
        `The largest element${issue.element ? ` (\`${issue.element.selector}\`)` : ''} finished painting at **${formatValue(issue.value, 'ms')}**.`,
      )
      if (num('ttfb')) lines.push(`The server took ${num('ttfb')}ms to send the first byte.`)
      if (d.isImage && num('resourceLoad'))
        lines.push(
          `Downloading its image took ${num('resourceLoad')}ms${issue.resourceURL ? ` (\`${issue.resourceURL}\`)` : ''}.`,
        )
      break
    }
    case 'heavy-resource': {
      lines.push(
        `\`${issue.resourceURL}\` is **${formatValue(issue.value, 'bytes')}** and took ${num('loadMs')}ms to download.`,
      )
      if (num('decodedSize') && num('transferSize') && num('decodedSize') > num('transferSize') * 1.5) {
        lines.push(
          `It was compressed on the wire (${formatValue(num('transferSize'), 'bytes')} transferred, ${formatValue(num('decodedSize'), 'bytes')} decoded).`,
        )
      }
      if (issue.element)
        lines.push(
          `It's used by \`${issue.element.selector}\`${issue.element.source ? ` at \`${short(issue.element.source.file)}:${issue.element.source.line}\`` : ''}.`,
        )
      break
    }
    case 'oversized-image': {
      lines.push(
        `The image is **${d.naturalSize}** but displayed at **${d.displayedSize}**${num('devicePixelRatio') > 1 ? ` on a ${d.devicePixelRatio}× screen` : ''}: ${issue.value}× more pixels than needed${num('bytes') ? `, ${formatValue(num('bytes'), 'bytes')} downloaded` : ''}.`,
      )
      lines.push(`A **${d.suggestedWidth}px-wide** version would look identical here.`)
      if (issue.element?.source)
        lines.push(`It's rendered at \`${short(issue.element.source.file)}:${issue.element.source.line}\`.`)
      break
    }
    case 'render-blocking': {
      lines.push(
        `\`${issue.resourceURL}\` held back the first paint for **${issue.value}ms**${num('bytes') >= 1024 ? ` (${formatValue(num('bytes'), 'bytes')})` : ''}. Nothing could be shown until it finished loading.`,
      )
      break
    }
  }
  return lines.filter(Boolean)
}

const fnName = (name: string) => (!name || name === '(anonymous)' ? 'anonymous function' : `\`${name}()\``)

function hotLines(hot: HotFrame[]): Finding[] {
  if (!hot.length) return []
  return [
    {
      text: 'Where the time went in your code:',
      items: hot
        .slice(0, 4)
        .map(
          (p) =>
            `${fnName(p.functionName)} · **${p.totalMs}ms**${p.source ? ` · \`${short(p.source.file)}:${p.source.line}\`` : ''}`,
        ),
    },
  ]
}

function renderLines(renders: RenderSummary[] | undefined): Finding[] {
  if (!renders?.length) return []
  const top = renders
    .filter((r) => r.selfMs >= 0.5)
    .slice(0, 4)
    .map(
      (r) =>
        `\`<${r.component}>\`${r.count > 1 ? ` ×${r.count.toLocaleString()}` : ''} · **${r.selfMs}ms**${r.source ? ` · \`${short(r.source.file)}:${r.source.line}\`` : ''}`,
    )
  return top.length ? [{ text: 'Components rendered at the same time:', items: top }] : []
}

function short(file: string): string {
  const parts = file.split('/')
  return parts.length > 3 ? parts.slice(-3).join('/') : file
}
