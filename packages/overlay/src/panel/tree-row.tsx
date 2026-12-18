/** @jsxImportSource preact */
import { formatValue, type Issue, primaryLocation } from '@quicktrace/core'
import { IssueIcon } from '../icons'
import { KIND_COLOR } from '../theme'
import { shortTitle, treeName, whereOf } from './issue-names'
import { Value } from './parts'
import { type GroupBy, gaugeFill } from './tree-model'
import type { PanelProps } from './types'

type Props = PanelProps & { issue: Issue; more: number; showPage: boolean; view: GroupBy }

export function TreeRow({ issue, more, showPage, view, selected, onSelect, onHover }: Props) {
  const name = view === 'kind' ? treeName(issue) : shortTitle(issue).replace(/ · <[^>]+>$/, '')
  const isComponent = name.startsWith('<')
  const isSelected = selected?.id === issue.id
  const budget = formatValue(issue.threshold.needsImprovement, issue.unit)
  const line = primaryLocation(issue)?.line

  return (
    <button
      type="button"
      class={`qt-node sev-${issue.severity}${isSelected ? ' selected' : ''}`}
      role="treeitem"
      aria-selected={isSelected}
      onClick={() => onSelect(issue)}
      onMouseEnter={() => onHover(issue)}
      title={`${issue.title} · ${formatValue(issue.value, issue.unit)} (budget ${budget})`}
    >
      <span class={`name${isComponent ? ' comp' : ''}`}>
        {view === 'component' && (
          <span class="kicon" style={{ '--k': KIND_COLOR[issue.kind] }}>
            <IssueIcon issue={issue} />
          </span>
        )}
        {isComponent ? <ComponentName name={name} /> : name}
        {more > 0 && <span class="key"> ×{more + 1}</span>}
      </span>
      <span class="where mono">
        {rowLocation(view, issue, line)}
        {showPage && ` ${issue.page}`}
      </span>
      <Gauge issue={issue} />
      <span class="val num">
        <Value issue={issue} />
      </span>
    </button>
  )
}

function rowLocation(view: GroupBy, issue: Issue, line: number | undefined) {
  if (view === 'kind') return whereOf(issue)
  if (line) return `:${line}`
  return ''
}

function ComponentName({ name }: { name: string }) {
  return (
    <>
      <span class="angle">&lt;</span>
      {name.slice(1, -1)}
      <span class="angle">&gt;</span>
    </>
  )
}

/** Value against budget at a glance: the tick is the budget, the fill is the measurement. */
function Gauge({ issue }: { issue: Issue }) {
  const { fill, over } = gaugeFill(issue.value, issue.threshold.needsImprovement)
  return (
    <span class={`gauge ${issue.severity}${over ? ' over' : ''}`} aria-hidden="true">
      <span class="fill" style={{ width: `${fill * 100}%` }} />
      <span class="tick" />
    </span>
  )
}
