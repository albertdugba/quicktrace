import type { Capabilities, Issue } from '@quicktrace/protocol'
import { describeConditions } from '../conditions'
import { diagnose } from '../diagnose'
import { docsFor } from '../docs'
import { EXPLAIN } from '../explain'
import { formatValue } from '../format-value'
import { insightFor } from '../insights'
import { primaryLocation } from '../primary-location'
import { formatSource, section } from './tables'

const budgetOf = (issue: Issue) => formatValue(issue.threshold.needsImprovement, issue.unit)

function insightNote(issue: Issue): string {
  const insight = insightFor(issue)
  return insight.source === 'chrome'
    ? `, Chrome DevTools insight \`${insight.name}\``
    : `, Quicktrace \`${insight.name}\``
}

export function summarySection(issue: Issue): string[] {
  const measured = formatValue(issue.value, issue.unit)
  const poor = formatValue(issue.threshold.poor, issue.unit)

  return [
    `## Performance issue: ${issue.title}`,
    '',
    `- **Kind:** ${EXPLAIN[issue.kind].label} (\`${issue.kind}\`)${insightNote(issue)}`,
    `- **Measured:** ${measured} — ${issue.severity} (budget ${budgetOf(issue)}, poor at ${poor})`,
    `- **Page:** \`${issue.page}\``,
    `- **Seen:** ${issue.count}×`,
  ]
}

export function findingsSection(issue: Issue): string[] {
  const lines = diagnose(issue).flatMap((finding) =>
    typeof finding === 'string'
      ? [`- ${finding}`]
      : [`- ${finding.text}`, ...finding.items.map((item) => `  - ${item}`)],
  )
  return section('What we found', lines)
}

/** Component, source, element and resource: whichever the issue has. */
export function whereLines(issue: Issue): string[] {
  const primary = primaryLocation(issue)
  const component = issue.element?.component ?? issue.component
  const lines: string[] = []

  if (component) lines.push(`- **Component:** \`<${component}>\``)
  if (primary) {
    const inFunction = primary.functionName ? ` (in \`${primary.functionName}\`)` : ''
    lines.push(`- **Source:** \`${formatSource(primary)}\`${inFunction}`)
  }
  if (issue.element) lines.push(`- **Element:** \`${issue.element.selector}\` (${issue.element.label})`)
  if (issue.resourceURL) lines.push(`- **Resource:** \`${issue.resourceURL}\``)

  return lines
}

/** The code around the primary location, with the line itself marked `>`. */
export function codeSection(issue: Issue): string[] {
  const primary = primaryLocation(issue)
  const snippet = primary?.snippet
  if (!primary || !snippet) return []

  const extension = primary.file.split('.').pop() ?? ''
  const numbered = snippet.lines.map((text, index) => {
    const lineNumber = snippet.startLine + index
    const marker = lineNumber === primary.line ? '>' : ' '
    return `${marker} ${String(lineNumber).padStart(4)} | ${text}`
  })

  return ['', `### Code (${primary.file}, line ${primary.line})`, `\`\`\`${extension}`, ...numbered, '```']
}

export const measurementsSection = (issue: Issue) =>
  section(
    'Measurements',
    Object.entries(issue.details).map(([key, value]) => `- ${key}: ${value}`),
  )

export const relatedElementsSection = (issue: Issue) =>
  section(
    'Other elements involved',
    (issue.relatedElements ?? []).slice(0, 5).map((element) => `- \`${element.selector}\` (${element.label})`),
  )

export const conditionsSection = (conditions: Capabilities | undefined) =>
  conditions
    ? ['', '### Measurement conditions', ...describeConditions(conditions).map((condition) => `- ${condition}`)]
    : []

export function guidanceSection(issue: Issue): string[] {
  const explanation = EXPLAIN[issue.kind]
  const references = docsFor(issue.kind, String(issue.details.type ?? '')).map(
    (doc) => `- [${doc.title}](${doc.url}) (${doc.source}): ${doc.summary}`,
  )

  return [
    '',
    '### Why it matters',
    explanation.why,
    '',
    '### Typical fixes',
    ...explanation.fixes.map((fix) => `- ${fix}`),
    ...section('References', references),
  ]
}

export function taskSection(issue: Issue): string[] {
  const label = EXPLAIN[issue.kind].label.toLowerCase()

  return [
    '',
    '### Task',
    `Find the root cause of this ${label} in the codebase and fix it. Keep behaviour the same. ` +
      `After the fix, the measurement above should drop below ${budgetOf(issue)}; explain what you changed and why it helps.`,
    '',
    `If the \`quicktrace\` MCP tools are available, confirm the fix before calling it done: ` +
      `\`verify_fix\` with id \`${issue.id}\`, then \`wait_for_fix_check\`.`,
  ]
}
