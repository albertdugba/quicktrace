import { type ElementReport, formatValue } from '@quicktrace/core'

/** The element report as a prompt: what was measured, where it lives. */
export function formatElementForAI(r: ElementReport): string {
  const lines = [
    `## Performance of ${r.component ? `\`<${r.component}>\`` : `\`${r.label}\``} (measured by Quicktrace)`,
    '',
    `- **Element:** \`${r.selector}\`, ${r.width}×${r.height}, ${r.nodes.toLocaleString()} DOM nodes, depth ${r.depth}`,
    r.source ? `- **Source:** \`${r.source.file}:${r.source.line}\`` : '',
    `- **Interactions while measured:** ${r.interactions.count ? `${r.interactions.count}, worst ${Math.round(r.interactions.worst)}ms, ${r.interactions.overBudget} over budget` : 'none'}`,
    `- **Renders inside it:** ${r.renders.count ? `${r.renders.count} in ${r.renders.commits} updates, ${r.renders.ms}ms total` : 'none'}`,
    ...r.renders.components
      .slice(0, 6)
      .map(
        (c) =>
          `  - \`<${c.component}>\` ×${c.count}, ${c.selfMs}ms (${c.reasons.join(', ') || 'no reason recorded'})${c.source ? `, \`${c.source.file}:${c.source.line}\`` : ''}`,
      ),
    `- **Layout shifts:** ${r.shifts.count ? `${r.shifts.count}, score ${r.shifts.score}` : 'none'}`,
    `- **Issues:** ${r.issues.length ? r.issues.map((i) => `${i.title} (${formatValue(i.value, i.unit)})`).join('; ') : 'none'}`,
    '',
    '### Task',
    'Review this component for performance: reduce unnecessary renders and slow interactions shown above without changing behaviour. Explain what you changed and why.',
  ]
  return lines.filter((l) => l !== '').join('\n')
}

/* ───────────────────────── Shared bits ───────────────────────── */
