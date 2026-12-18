import type { Issue, ScriptAttribution, SourceLocation } from '@quicktrace/protocol'

type StackFrame = NonNullable<Issue['stack']>[number]
type ProfileFrame = NonNullable<Issue['profile']>[number]

export function formatSource(source: SourceLocation): string {
  return `${source.file}:${source.line}:${source.column}`
}

function scriptLocation(script: ScriptAttribution): string {
  if (script.library) return `${script.library} (dependency)`
  if (script.source) return formatSource(script.source)
  if (!script.sourceURL) return '(inline or unknown)'

  return script.charPosition >= 0 ? `${script.sourceURL} @ char ${script.charPosition}` : script.sourceURL
}

function stackLocation(frame: StackFrame): string {
  if (frame.library) return `(${frame.library})`
  if (frame.source) return `— ${formatSource(frame.source)}`
  return ''
}

function profileLocation(sample: ProfileFrame): string {
  if (sample.library) return `${sample.library} (dependency)`
  if (sample.source) return formatSource(sample.source)
  return '?'
}

/** A Markdown section: a blank line, its heading, then its lines. Nothing when it has no lines. */
export const section = (heading: string, lines: string[]) => (lines.length ? ['', `### ${heading}`, ...lines] : [])

const tableRow = (cells: Array<string | number>) => `| ${cells.join(' | ')} |`
const tableHeader = (columns: string[]) => [tableRow(columns), `|${columns.map(() => '---').join('|')}|`]

/** A Markdown table section, or nothing when there are no rows. */
function tableSection<Row>(
  heading: string,
  columns: string[],
  rows: Row[] | undefined,
  cells: (row: Row) => Array<string | number>,
) {
  if (!rows?.length) return []
  return section(heading, [...tableHeader(columns), ...rows.map((row) => tableRow(cells(row)))])
}

export const stackSection = (issue: Issue) =>
  section(
    'Call stack (innermost first)',
    (issue.stack ?? []).map((frame) => `- \`${frame.functionName || '(anonymous)'}\` ${stackLocation(frame)}`),
  )

export const profileSection = (issue: Issue) =>
  tableSection(
    'Hottest functions while it happened (CPU samples)',
    ['total', 'self', 'function', 'location'],
    issue.profile,
    (frame) => [`${frame.totalMs}ms`, `${frame.selfMs}ms`, `\`${frame.functionName}\``, profileLocation(frame)],
  )

export const rendersSection = (issue: Issue) =>
  tableSection(
    'Components rendered while it happened',
    ['component', 'renders', 'time', 'why', 'source'],
    issue.renders,
    (render) => [
      `\`<${render.component}>\`${render.isTrigger ? ' (trigger)' : ''}`,
      render.count,
      `${render.selfMs}ms`,
      render.reasons.join(', ') || '-',
      render.source ? formatSource(render.source) : '-',
    ],
  )

export const scriptsSection = (issue: Issue) =>
  tableSection(
    'Scripts running at the time (longest first)',
    ['duration', 'forced layout', 'invoker', 'function', 'location'],
    issue.scripts,
    (script) => [
      `${script.duration}ms`,
      `${script.forcedLayoutDuration}ms`,
      script.invoker || '-',
      script.functionName || '(anonymous)',
      scriptLocation(script),
    ],
  )
