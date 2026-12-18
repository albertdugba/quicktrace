/** @jsxImportSource preact */
import { buildFixes } from '@quicktrace/core'
import { useState } from 'preact/hooks'
import { Empty } from './empty'
import { FixList } from './fix-list'
import { GroupedList } from './grouped-list'
import { buckets, countLabel, GROUP_KEY, type GroupBy, group, nextSelection } from './tree-model'
import type { PanelProps } from './types'
import { ViewSwitch } from './view-switch'

type IssueListProps = PanelProps & { route: string; filtered: boolean }

/** The list pane: fixes by default, or issues grouped by kind or component. */
export function IssueList(props: IssueListProps) {
  const [view, setView] = useState<GroupBy>(() => (localStorage.getItem(GROUP_KEY) as GroupBy) || 'fixes')
  const rows = group(props.issues)
  if (rows.length === 0)
    return props.filtered ? <div class="qt-none">No issues match.</div> : <Empty route={props.route} />

  const fixes = view === 'fixes' ? buildFixes(props.issues) : []
  const groups = view === 'fixes' ? [] : buckets(rows, view)
  const visible =
    view === 'fixes' ? fixes.map((fix) => fix.primary) : groups.flatMap((bucket) => bucket.rows.map((row) => row.issue))
  const issueCount = rows.reduce((sum, row) => sum + 1 + row.more, 0)

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return

    event.preventDefault()
    const next = nextSelection(visible, props.selected?.id, event.key)

    if (next) props.onSelect(next)
  }

  const changeView = (next: GroupBy) => {
    setView(next)
    localStorage.setItem(GROUP_KEY, next)
  }

  return (
    <>
      <ViewSwitch label={countLabel(view, fixes.length, issueCount)} view={view} onChange={changeView} />
      {view === 'fixes' ? (
        <FixList {...props} fixes={fixes} onKey={onKey} />
      ) : (
        <GroupedList {...props} buckets={groups} view={view} onKey={onKey} />
      )}
    </>
  )
}
