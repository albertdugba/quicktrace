/** @jsxImportSource preact */
import type { ElementReport, Issue } from '@quicktrace/core'
import { IssueLink } from '../issue-link'
import { KeyValues, Section } from '../parts'

export function ElementLayout({ report }: { report: ElementReport }) {
  const shifts = report.shifts.count ? `${report.shifts.count} (score ${report.shifts.score})` : 'none'
  return (
    <Section title="Layout">
      <KeyValues
        rows={[
          ['domNodes', report.nodes.toLocaleString()],
          ['depth', String(report.depth)],
          ['size', `${report.width}×${report.height}`],
          ['layoutShifts', shifts],
        ]}
      />
    </Section>
  )
}

interface ElementIssuesProps {
  issues: Issue[]
  onSelect: (issue: Issue) => void
}

export function ElementIssues({ issues, onSelect }: ElementIssuesProps) {
  return (
    <Section title={issues.length ? `Issues here (${issues.length})` : 'Issues here'}>
      {issues.length ? (
        issues.map((issue) => <IssueLink key={issue.id} issue={issue} onSelect={onSelect} />)
      ) : (
        <p class="qt-hint">No issues recorded on this element or inside it.</p>
      )}
    </Section>
  )
}
