import { type ElementReport, formatValue } from '@quicktrace/core'

/** The element report as a prompt: what was measured, where it lives. */
export function formatElementForAI(report: ElementReport): string {
  const lines = [
    `## Performance of ${report.component ? `\`<${report.component}>\`` : `\`${report.label}\``} (measured by Quicktrace)`,
    '',
    `- **Element:** \`${report.selector}\`, ${report.width}×${report.height}, ${report.nodes.toLocaleString()} DOM nodes, depth ${report.depth}`,
    report.source ? `- **Source:** \`${report.source.file}:${report.source.line}\`` : '',
    `- **Interactions while measured:** ${report.interactions.count ? `${report.interactions.count}, worst ${Math.round(report.interactions.worst)}ms, ${report.interactions.overBudget} over budget` : 'none'}`,
    `- **Renders inside it:** ${report.renders.count ? `${report.renders.count} in ${report.renders.commits} updates, ${report.renders.ms}ms total` : 'none'}`,
    ...report.renders.components
      .slice(0, 6)
      .map(
        (component) =>
          `  - \`<${component.component}>\` ×${component.count}, ${component.selfMs}ms (${component.reasons.join(', ') || 'no reason recorded'})${component.source ? `, \`${component.source.file}:${component.source.line}\`` : ''}`,
      ),
    `- **Layout shifts:** ${report.shifts.count ? `${report.shifts.count}, score ${report.shifts.score}` : 'none'}`,
    `- **Issues:** ${report.issues.length ? report.issues.map((issue) => `${issue.title} (${formatValue(issue.value, issue.unit)})`).join('; ') : 'none'}`,
    '',
    '### Task',
    'Review this component for performance: reduce unnecessary renders and slow interactions shown above without changing behaviour. Explain what you changed and why.',
  ]
  return lines.filter((line) => line !== '').join('\n')
}
