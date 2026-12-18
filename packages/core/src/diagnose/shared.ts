import type { HotFrame, Issue, RenderSummary, SourceLocation } from '@quicktrace/protocol'

/** A finding is a sentence, or a short heading with one row per item. */
export type Finding = string | { text: string; items: string[] }

/** Accessors every diagnosis reads the measured details through. */
export function factsOf(issue: Issue) {
  const details = issue.details
  return {
    d: details,
    num: (key: string) => (typeof details[key] === 'number' ? (details[key] as number) : 0),
    at: (location?: SourceLocation) => (location ? ` (\`${short(location.file)}:${location.line}\`)` : ''),
    hotApp: issue.profile?.filter((frame) => !frame.library) ?? [],
  }
}

const fnName = (name: string) => (!name || name === '(anonymous)' ? 'anonymous function' : `\`${name}()\``)

export function hotLines(hot: HotFrame[]): Finding[] {
  if (!hot.length) return []
  return [
    {
      text: 'Where the time went in your code:',
      items: hot
        .slice(0, 4)
        .map(
          (frame) =>
            `${fnName(frame.functionName)} · **${frame.totalMs}ms**${frame.source ? ` · \`${short(frame.source.file)}:${frame.source.line}\`` : ''}`,
        ),
    },
  ]
}

export function renderLines(renders: RenderSummary[] | undefined): Finding[] {
  if (!renders?.length) return []
  const top = renders
    .filter((render) => render.selfMs >= 0.5)
    .slice(0, 4)
    .map(
      (render) =>
        `\`<${render.component}>\`${render.count > 1 ? ` ×${render.count.toLocaleString()}` : ''} · **${render.selfMs}ms**${render.source ? ` · \`${short(render.source.file)}:${render.source.line}\`` : ''}`,
    )
  return top.length ? [{ text: 'Components rendered at the same time:', items: top }] : []
}

export function short(file: string): string {
  const parts = file.split('/')
  return parts.length > 3 ? parts.slice(-3).join('/') : file
}
