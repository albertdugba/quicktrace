import type { Capabilities, Issue, ScriptAttribution, SourceLocation } from '@quicktrace/protocol'
import { describeConditions } from './conditions'
import { diagnose } from './diagnose'
import { docsFor } from './docs'
import { insightFor } from './insights'
import { formatValue } from './format-value'

export { formatValue }
import { EXPLAIN } from './explain'

export function formatSource(source: SourceLocation): string {
  return `${source.file}:${source.line}:${source.column}`
}

function scriptLocation(s: ScriptAttribution): string {
  if (s.library) return `${s.library} (dependency)`
  if (s.source) return formatSource(s.source)
  if (!s.sourceURL) return '(inline or unknown)'
  return s.charPosition >= 0 ? `${s.sourceURL} @ char ${s.charPosition}` : s.sourceURL
}

/**
 * Markdown description of an issue, written for a coding agent: what was
 * measured, where it points in the code, and how to verify a fix.
 */
export function formatIssueForAI(issue: Issue, conditions?: Capabilities): string {
  const ex = EXPLAIN[issue.kind]
  const budget = formatValue(issue.threshold.needsImprovement, issue.unit)
  const lines: string[] = [
    `## Performance issue: ${issue.title}`,
    '',
    `- **Kind:** ${ex.label} (\`${issue.kind}\`)${(() => {
      const insight = insightFor(issue)
      return insight.source === 'chrome' ? `, Chrome DevTools insight \`${insight.name}\`` : `, Quicktrace \`${insight.name}\``
    })()}`,
    `- **Measured:** ${formatValue(issue.value, issue.unit)} — ${issue.severity} (budget ${budget}, poor at ${formatValue(issue.threshold.poor, issue.unit)})`,
    `- **Page:** \`${issue.page}\``,
    `- **Seen:** ${issue.count}×`,
  ]

  const findings = diagnose(issue)
  if (findings.length) {
    lines.push('', '### What we found')
    for (const f of findings) {
      if (typeof f === 'string') lines.push(`- ${f}`)
      else lines.push(`- ${f.text}`, ...f.items.map((item) => `  - ${item}`))
    }
  }

  const primary = primaryLocation(issue)
  const component = issue.element?.component ?? issue.component
  if (component) lines.push(`- **Component:** \`<${component}>\``)
  if (primary) lines.push(`- **Source:** \`${formatSource(primary)}\`${primary.functionName ? ` (in \`${primary.functionName}\`)` : ''}`)
  if (issue.element) lines.push(`- **Element:** \`${issue.element.selector}\` (${issue.element.label})`)
  if (issue.resourceURL) lines.push(`- **Resource:** \`${issue.resourceURL}\``)

  if (primary?.snippet) {
    const ext = primary.file.split('.').pop() ?? ''
    lines.push('', `### Code (${primary.file}, line ${primary.line})`, '```' + ext)
    primary.snippet.lines.forEach((text, i) => {
      const n = primary.snippet!.startLine + i
      lines.push(`${n === primary.line ? '>' : ' '} ${String(n).padStart(4)} | ${text}`)
    })
    lines.push('```')
  }

  if (issue.stack?.length) {
    lines.push('', '### Call stack (innermost first)')
    for (const f of issue.stack) lines.push(`- \`${f.functionName || '(anonymous)'}\` ${f.library ? `(${f.library})` : f.source ? `— ${formatSource(f.source)}` : ''}`)
  }

  if (issue.profile?.length) {
    lines.push('', '### Hottest functions while it happened (CPU samples)')
    lines.push('| total | self | function | location |', '|---|---|---|---|')
    for (const p of issue.profile) {
      lines.push(`| ${p.totalMs}ms | ${p.selfMs}ms | \`${p.functionName}\` | ${p.library ? `${p.library} (dependency)` : p.source ? formatSource(p.source) : '?'} |`)
    }
  }

  if (issue.renders?.length) {
    lines.push('', '### Components rendered while it happened')
    lines.push('| component | renders | time | why | source |', '|---|---|---|---|---|')
    for (const r of issue.renders) {
      lines.push(`| \`<${r.component}>\`${r.isTrigger ? ' (trigger)' : ''} | ${r.count} | ${r.selfMs}ms | ${r.reasons.join(', ') || '-'} | ${r.source ? formatSource(r.source) : '-'} |`)
    }
  }

  const details = Object.entries(issue.details)
  if (details.length) {
    lines.push('', '### Measurements')
    for (const [key, value] of details) lines.push(`- ${key}: ${value}`)
  }

  if (issue.scripts?.length) {
    lines.push('', '### Scripts running at the time (longest first)')
    lines.push('| duration | forced layout | invoker | function | location |')
    lines.push('|---|---|---|---|---|')
    for (const s of issue.scripts) {
      lines.push(
        `| ${s.duration}ms | ${s.forcedLayoutDuration}ms | ${s.invoker || '-'} | ${s.functionName || '(anonymous)'} | ${scriptLocation(s)} |`,
      )
    }
  }

  if (issue.relatedElements?.length) {
    lines.push('', '### Other elements involved')
    for (const el of issue.relatedElements.slice(0, 5)) lines.push(`- \`${el.selector}\` (${el.label})`)
  }

  if (conditions) lines.push('', '### Measurement conditions', ...describeConditions(conditions).map((l) => `- ${l}`))

  lines.push('', '### Why it matters', ex.why, '', '### Typical fixes', ...ex.fixes.map((f) => `- ${f}`))
  const refs = docsFor(issue.kind, String(issue.details.type ?? ''))
  if (refs.length) lines.push('', '### References', ...refs.map((d) => `- [${d.title}](${d.url}) (${d.source}): ${d.summary}`))
  lines.push(
    '',
    '### Task',
    `Find the root cause of this ${ex.label.toLowerCase()} in the codebase and fix it. Keep behaviour the same. ` +
      `After the fix, the measurement above should drop below ${budget}; explain what you changed and why it helps.`,
  )
  return lines.join('\n')
}

/**
 * The best single place in the code to look: the app script that did the work,
 * otherwise the element's source from the build plugin.
 */
export function primaryLocation(issue: Issue): SourceLocation | undefined {
  if (issue.callSite?.source) return issue.callSite.source
  // CPU samples beat the script entry point: a timer callback that calls
  // parseFeed() should point at parseFeed, where the time was actually spent.
  const hot = issue.profile?.filter((p) => p.source && !p.library && p.selfMs > 0).sort((a, b) => b.selfMs - a.selfMs)[0]
  if (hot?.source) return { ...hot.source, functionName: hot.source.functionName ?? hot.functionName }
  if (issue.culprit?.source) return issue.culprit.source
  const appScript = issue.scripts?.find((s) => s.source && !s.library)
  if (appScript?.source) return appScript.source
  const trigger = issue.renders?.find((r) => r.isTrigger && r.source)
  return trigger?.source ?? issue.element?.source
}
