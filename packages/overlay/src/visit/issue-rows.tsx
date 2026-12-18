/** @jsxImportSource preact */
import { EXPLAIN, type FixCheck, formatValue, type Issue } from '@quicktrace/core'
import type { ComponentChildren } from 'preact'
import { IssueIcon } from '../icons'
import type { PanelProps } from '../panel/types'
import { KIND_COLOR } from '../theme'
import type { Arrival } from './arrivals'
import { type FixedRow, type Group, type IssueRow, symptomNote } from './issue-groups'
import { momentOf } from './moment'
import { isFilePart, metaOf, overBudget, subjectOf, whenOf } from './row-text'

type Props = PanelProps & {
  groups: Group[]
  arrivals: ReadonlyMap<string, Arrival>
  onKey: (event: KeyboardEvent) => void
}

/** Issues in their groups: one row per root cause, symptoms folded under it, proved fixes kept at the end. */
export function IssueRows(props: Props) {
  return (
    <div class="qt-rows" role="tree" tabIndex={0} onKeyDown={props.onKey} onMouseLeave={() => props.onHover(null)}>
      {props.groups.map((group) => (
        <div key={group.key} role="group" aria-label={group.label} class="qt-rgroup">
          <div class="qt-rgroup-head">
            {group.label}
            <span class="n">{group.rows.length}</span>
          </div>
          {group.rows.map((row) =>
            row.type === 'issue' ? (
              <CauseRows key={row.issue.id} {...props} row={row} />
            ) : (
              <FixedRowView key={row.check.id} row={row} />
            ),
          )}
        </div>
      ))}
    </div>
  )
}

function CauseRows(props: Props & { row: IssueRow }) {
  const { issue, symptoms, repeats } = props.row
  const check = props.fixChecks.find((candidate) => candidate.id === issue.id)
  return (
    <>
      <RowShell {...props} issue={issue}>
        <span class="tile" style={{ '--k': KIND_COLOR[issue.kind] }}>
          <IssueIcon issue={issue} />
        </span>
        <span class="t">{subjectOf(issue)}</span>
        <span class={`v ${issue.severity}`}>{formatValue(issue.value, issue.unit)}</span>
        <span class="m">
          {metaOf(issue, momentOf(issue, props.timeline), props.visitStart).map((part) => (
            <span key={part} class={isFilePart(part) ? 'mono' : undefined}>
              {part}
            </span>
          ))}
          {repeats.length > 0 && (
            <span data-tip="Rows that read the same are folded into one">{repeats.length + 1} times</span>
          )}
          <CheckPill check={check} />
        </span>
        <span class="b">{overBudget(issue)}</span>
      </RowShell>
      {repeats.map((repeat) => (
        <RowShell key={repeat.id} {...props} issue={repeat} isSymptom>
          <span class="t">
            {EXPLAIN[repeat.kind].label}
            <span class="note"> · {repeatNote(repeat, props)}</span>
          </span>
          <span class={`v ${repeat.severity}`}>{formatValue(repeat.value, repeat.unit)}</span>
        </RowShell>
      ))}
      {symptoms.map((symptom) => (
        <RowShell key={symptom.id} {...props} issue={symptom} isSymptom>
          <span class="t">
            {EXPLAIN[symptom.kind].label}
            <span class="note"> · {symptomNote(issue)}</span>
          </span>
          <span class={`v ${symptom.severity}`}>{formatValue(symptom.value, symptom.unit)}</span>
        </RowShell>
      ))}
    </>
  )
}

// What tells a repeat apart from the row above: its phase when React says, otherwise when it happened.
function repeatNote(repeat: Issue, props: Props): string {
  if (repeat.details.cause === 'mount') return 'the first render'
  if (repeat.details.cause === 'state') return 'a later update'
  const when = whenOf(repeat, momentOf(repeat, props.timeline), props.visitStart)
  return when ? `again, ${when}` : 'again'
}

type RowShellProps = Props & { issue: Issue; isSymptom?: boolean; children: ComponentChildren }

function RowShell(props: RowShellProps) {
  const isSelected = props.selected?.id === props.issue.id
  const arrival = props.arrivals.get(props.issue.id)
  return (
    <div
      role="treeitem"
      aria-selected={isSelected}
      tabIndex={-1}
      class={`qt-row${props.isSymptom ? ' symptom' : ''}${isSelected ? ' sel' : ''}${arrival ? ` arrive-${arrival}` : ''}`}
      onClick={() => props.onSelect(props.issue)}
      onKeyDown={(event) => event.key === 'Enter' && props.onSelect(props.issue)}
      onMouseEnter={() => props.onHover(props.issue)}
    >
      {props.children}
    </div>
  )
}

function CheckPill({ check }: { check: FixCheck | undefined }) {
  if (check?.status === 'waiting')
    return (
      <span class="pill checking">
        <i />
        checking
      </span>
    )
  if (check?.status === 'still-slow')
    return (
      <span class="pill still-slow" data-tip="Your last fix did not bring it under budget">
        still slow
      </span>
    )
  return null
}

function FixedRowView({ row: { check } }: { row: FixedRow }) {
  return (
    <div class="qt-row fixed" role="treeitem" aria-selected={false} tabIndex={-1}>
      <span class="tile" style={{ '--k': KIND_COLOR[check.kind] }}>
        <IssueIcon issue={{ kind: check.kind, details: {} }} />
      </span>
      <span class="t">{check.title}</span>
      <span class="v">{check.after === undefined ? '—' : formatValue(check.after, check.unit)}</span>
      <span class="m">
        <span class="pill fixed">✓ fixed</span>
        <span>{check.evidence === 'not-repeated' ? 'did not happen again' : 'measured after your edit'}</span>
      </span>
      <span class="b">
        was <s>{formatValue(check.before, check.unit)}</s>
      </span>
    </div>
  )
}
