/** @jsxImportSource preact */
import { buildFixes, type Issue } from '@quicktrace/core'
import { useMemo } from 'preact/hooks'
import { FixRow } from '../panel/fix-list'
import { Nothing } from '../panel/panel'
import type { PanelProps } from '../panel/types'

// The fixes worth doing now; the rest are in the list on the left.
const TOP_FIXES = 4

type Props = PanelProps & { pageIssues: Issue[] }

/**
 * What the right pane shows before anything is picked: the few changes that
 * would speed up this page most, each with its payoff, rather than an empty pane.
 */
export function PageSummary(props: Props) {
  const fixes = useMemo(() => buildFixes(props.pageIssues), [props.pageIssues])
  const top = fixes.slice(0, TOP_FIXES)
  if (!top[0]) return <Nothing count={0} />

  const cleared = top.reduce((sum, fix) => sum + fix.issues.length, 0)
  const where = props.scope === 'all' ? 'this app' : 'this page'

  return (
    <div class="qt-summary-pane qt-scroll">
      <header class="qt-sumhead">
        <h3>
          {fixes.length === 1 ? 'One change' : `${fixes.length} changes`} would speed up {where}
        </h3>
        <p>{clearsLine(top.length, fixes.length, cleared, props.pageIssues.length)}</p>
      </header>
      <div class="qt-fixes" role="listbox" aria-label="Top fixes">
        {top.map((fix) => (
          <FixRow key={fix.primary.id} {...props} fix={fix} />
        ))}
      </div>
      <p class="qt-sumfoot">Pick a fix or an issue to see the evidence and the code.</p>
    </div>
  )
}

/** "Together they clear all 5 issues." or "The top 4 clear 9 of 12 issues." */
function clearsLine(shown: number, total: number, cleared: number, issues: number): string {
  const clears = cleared >= issues ? `all ${issues} issues` : `${cleared} of ${issues} issues`
  if (shown === 1) return `It clears ${clears === 'all 1 issues' ? 'the one issue' : clears}.`
  return shown === total ? `Together they clear ${clears}.` : `The top ${shown} clear ${clears}.`
}
