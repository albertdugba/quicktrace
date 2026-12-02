/** @jsxImportSource preact */
import { buildFixes, type Issue } from '@quicktrace/core'
import { InlineText } from '../inline-text'
import { IssueLink } from '../issue-link'
import type { PanelProps } from '../types'

/** When one fix resolves several issues, say so and link the others. */
export function AlsoFixes(props: PanelProps & { issue: Issue }) {
  const fix = buildFixes(props.issues).find((f) => f.issues.some((i) => i.id === props.issue.id))
  if (!fix || fix.issues.length < 2) return null
  const others = fix.issues.filter((i) => i.id !== props.issue.id)

  return (
    <section class="qt-section qt-also">
      <h4>
        One fix, {fix.issues.length} issues: <InlineText text={fix.action} />
      </h4>
      {others.map((other) => (
        <IssueLink key={other.id} issue={other} onSelect={props.onSelect} />
      ))}
    </section>
  )
}
