/** @jsxImportSource preact */
import { buildFixes, type Issue } from '@quicktrace/core'
import { IssueLink } from '../issue-link'
import type { PanelProps } from '../types'

/** When one fix resolves several issues, say so and link the others. */
export function AlsoFixes(props: PanelProps & { issue: Issue }) {
  const fix = buildFixes(props.issues).find((candidate) =>
    candidate.issues.some((issue) => issue.id === props.issue.id),
  )
  if (!fix || fix.issues.length < 2) return null

  const others = fix.issues.filter((issue) => issue.id !== props.issue.id)

  return (
    <section class="qt-section qt-also">
      <h4>The same fix also clears</h4>
      {others.map((other) => (
        <IssueLink key={other.id} issue={other} onSelect={props.onSelect} />
      ))}
    </section>
  )
}
