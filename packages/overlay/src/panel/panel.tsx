/** @jsxImportSource preact */

import { EXPLAIN, type Issue } from '@quicktrace/core'
import { useRef, useState } from 'preact/hooks'
import { ElementView } from './element-view'
import { FixChecks } from './fix-checks'
import { IssueInspector } from './issue-inspector'
import { IssueList } from './issue-list'
import { shortTitle, treeName, whereOf } from './issue-names'
import { matcher } from './matcher'
import { Divider, LIST_KEY, SPLIT_AT, useWidth } from './split'
import { StatusBar } from './status-bar'
import { ThreadStrip } from './thread-strip'
import { Toolbar } from './toolbar'
import { type PanelProps, resolveScope } from './types'

const MIN_LIST_WIDTH = 220
const MIN_INSPECTOR_WIDTH = 300
const DEFAULT_LIST_SHARE = 0.42

/** Issues on the chosen page whose names, location or kind match the filter text. */
function filterIssues(issues: Issue[], route: string, query: string): Issue[] {
  const matches = matcher(query)
  const onRoute = route === 'all' ? issues : issues.filter((issue) => issue.page === route)
  const searchText = (issue: Issue) =>
    `${shortTitle(issue)} ${treeName(issue)} ${whereOf(issue)} ${issue.title} ${EXPLAIN[issue.kind].label}`

  return onRoute.filter((issue) => matches(searchText(issue)))
}

/** The list pane's width in split view: what the user dragged it to, kept within both panes' minimums. */
function useListWidth(panelWidth: number) {
  const [savedWidth, setSavedWidth] = useState(() => Number(localStorage.getItem(LIST_KEY)) || 0)
  const preferred = savedWidth || panelWidth * DEFAULT_LIST_SHARE
  const listWidth = Math.min(
    Math.max(preferred, MIN_LIST_WIDTH),
    Math.max(MIN_LIST_WIDTH, panelWidth - MIN_INSPECTOR_WIDTH),
  )

  const resizeBy = (deltaX: number, isDone: boolean) => {
    const next = Math.round(listWidth + deltaX)
    setSavedWidth(next)
    if (isDone) localStorage.setItem(LIST_KEY, String(next))
  }

  return [listWidth, resizeBy] as const
}

/** The classic panel: toolbar, thread strip, fix checks, then the list beside (or above) the inspector. */
export function Panel(props: PanelProps) {
  const { selected } = props
  const ref = useRef<HTMLElement>(null)
  const width = useWidth(ref)
  const isSplit = width >= SPLIT_AT
  const [query, setQuery] = useState('')
  const [listWidth, resizeList] = useListWidth(width)

  const route = resolveScope(props.scope, props.currentRoute)
  const scoped = filterIssues(props.issues, route, query)
  const isShowingDetail = !!(selected || props.focusedElement)

  return (
    <section
      ref={ref}
      class={`qt-panel surface ${isSplit ? 'split' : 'stack'}${props.closing ? ' closing' : ''}`}
      role="dialog"
      aria-label="Quicktrace"
    >
      <Toolbar {...props} route={route} query={query} onQuery={setQuery} />
      {props.capabilities.browser.longAnimationFrames && (
        <ThreadStrip
          frames={props.frames}
          issues={props.issues}
          route={route}
          selected={selected}
          onSelect={props.onSelect}
          onHover={props.onHover}
        />
      )}
      <FixChecks checks={props.fixChecks} onSelect={selectById(props)} onDismiss={props.onDismissCheck} />

      <div class="qt-panes">
        {(isSplit || !isShowingDetail) && (
          <div class="qt-pane list" style={isSplit ? { width: `${listWidth}px` } : undefined}>
            <IssueList {...props} issues={scoped} route={route} filtered={query.trim() !== ''} />
          </div>
        )}
        {isSplit && <Divider onDrag={resizeList} />}
        {(isSplit || isShowingDetail) && (
          <div class="qt-pane inspector">
            <InspectorContent {...props} selected={selected} wide={isSplit} count={scoped.length} />
          </div>
        )}
      </div>

      <StatusBar route={route} routes={props.routes} vitals={props.vitals} capabilities={props.capabilities} />
    </section>
  )
}

/** Opens a check's issue when it is still in the list (fixed ones have left it). */
function selectById(props: PanelProps): (id: string) => void {
  return (id) => {
    const issue = props.issues.find((candidate) => candidate.id === id)
    if (issue) props.onSelect(issue)
  }
}

type InspectorContentProps = PanelProps & { selected: Issue | null; wide: boolean; count: number }

function InspectorContent(props: InspectorContentProps) {
  if (props.selected)
    return <IssueInspector key={props.selected.id} {...props} issue={props.selected} back={!props.wide} />
  if (props.focusedElement) return <ElementView {...props} element={props.focusedElement} back={!props.wide} />
  return <Nothing count={props.count} />
}

export function Nothing({ count }: { count: number }) {
  return <div class="qt-nothing">{count ? 'Select an issue to inspect it.' : 'Nothing to inspect yet.'}</div>
}
