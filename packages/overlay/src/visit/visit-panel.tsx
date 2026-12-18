/** @jsxImportSource preact */
import { EXPLAIN, type Issue } from '@quicktrace/core'
import { useRef, useState } from 'preact/hooks'
import { shortTitle, treeName, whereOf } from '../panel/issue-names'
import { matchesQuery, parseQuery } from '../panel/issue-query'
import { Divider, LIST_KEY, SPLIT_AT, useWidth } from '../panel/split'
import { type PanelProps, resolveScope } from '../panel/types'
import { IssuesPane } from './issues-pane'
import { VisitTrack } from './timeline/visit-track'
import { VisitHeader } from './visit-header'
import { VisitInspector } from './visit-inspector'
import { VitalsBand } from './vitals-band'

/**
 * The panel: plain-language vitals on top, issues grouped by what went wrong on
 * the left, the selected issue on the right, each dated within the visit.
 */
export function VisitPanel(props: PanelProps) {
  const ref = useRef<HTMLElement>(null)
  const width = useWidth(ref)
  const isWide = width >= SPLIT_AT
  const [query, setQuery] = useState('')
  const [listWidth, setListWidth] = useState(() => Number(localStorage.getItem(LIST_KEY)) || 0)
  const route = resolveScope(props.scope, props.currentRoute)

  const scoped = filterIssues(props, route, query)
  const list = Math.min(Math.max(listWidth || width * 0.44, 260), Math.max(260, width - 320))
  const hasDetail = !!(props.selected || props.focusedElement)

  return (
    <section
      ref={ref}
      class={`qt-panel qt-visit surface ${isWide ? 'split' : 'stack'}${props.closing ? ' closing' : ''}`}
      role="dialog"
      aria-label="Quicktrace"
    >
      <VisitHeader {...props} route={route} />
      <VitalsBand
        route={route}
        routes={props.routes}
        vitals={props.vitals}
        capabilities={props.capabilities}
        lastVisit={props.lastVisit}
      />
      <VisitTrack {...props} route={route} />
      <div class="qt-panes">
        {(isWide || !hasDetail) && (
          <div class="qt-pane list" style={isWide ? { width: `${list}px` } : undefined}>
            <IssuesPane {...props} issues={scoped} route={route} query={query} onQuery={setQuery} />
          </div>
        )}
        {isWide && (
          <Divider
            onDrag={(deltaX, isDone) => {
              const next = Math.round(list + deltaX)
              setListWidth(next)
              if (isDone) localStorage.setItem(LIST_KEY, String(next))
            }}
          />
        )}
        {(isWide || hasDetail) && (
          <div class="qt-pane inspector">
            <VisitInspector {...props} back={!isWide} pageIssues={scoped} />
          </div>
        )}
      </div>
    </section>
  )
}

function filterIssues(props: PanelProps, route: string, query: string): Issue[] {
  const parsed = parseQuery(query)
  return props.issues.filter((issue) => {
    if (route !== 'all' && issue.page !== route) return false
    const searchText = `${shortTitle(issue)} ${treeName(issue)} ${whereOf(issue)} ${issue.title} ${EXPLAIN[issue.kind].label}`
    return matchesQuery(issue, parsed, searchText)
  })
}
