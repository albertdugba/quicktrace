/** @jsxImportSource preact */
import { EXPLAIN, type Issue } from '@quicktrace/core'
import { useMemo, useRef, useState } from 'preact/hooks'
import { shortTitle, treeName, whereOf } from '../panel/issue-names'
import { matchesQuery, parseQuery } from '../panel/issue-query'
import { Divider, LIST_KEY, SPLIT_AT, useWidth } from '../panel/split'
import { type PanelProps, resolveScope } from '../panel/types'
import { IssuesPane } from './issues-pane'
import { buildMoments } from './moments/moments'
import { shownIdOf } from './moments/shown'
import { useShown } from './moments/use-shown'
import { VisitHeader } from './visit-header'
import { VisitInspector } from './visit-inspector'

export function VisitPanel(props: PanelProps) {
  const ref = useRef<HTMLElement>(null)
  const width = useWidth(ref)
  const isWide = width >= SPLIT_AT
  const [query, setQuery] = useState('')
  const [listWidth, setListWidth] = useState(() => Number(localStorage.getItem(LIST_KEY)) || 0)
  const route = resolveScope(props.scope, props.currentRoute)

  const { currentRoute: page, visitStart, timeline, frames, fixChecks } = props
  const scoped = useMemo(() => filterIssues(props.issues, route, query), [props.issues, route, query])
  const moments = useMemo(
    () => buildMoments({ issues: scoped, frames, fixChecks, route, page, visitStart, timeline }),
    [scoped, frames, fixChecks, route, page, visitStart, timeline],
  )
  const { shown, select, showProof } = useShown(props, moments, isWide)
  const list = Math.min(Math.max(listWidth || width * 0.44, 260), Math.max(260, width - 320))
  const hasDetail = shown !== undefined

  return (
    <section
      ref={ref}
      class={`qt-panel qt-visit surface ${isWide ? 'split' : 'stack'}${props.closing ? ' closing' : ''}`}
      role="dialog"
      aria-label="Quicktrace"
    >
      <VisitHeader {...props} route={route} />
      <div class="qt-panes">
        {(isWide || !hasDetail) && (
          <div class="qt-pane list" style={isWide ? { width: `${list}px` } : undefined}>
            <IssuesPane
              {...props}
              issues={scoped}
              moments={moments}
              shownId={shownIdOf(shown)}
              route={route}
              query={query}
              onQuery={setQuery}
              onSelect={select}
              onProof={showProof}
            />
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
            <VisitInspector {...props} shown={shown} moments={moments} onSelect={select} back={!isWide} />
          </div>
        )}
      </div>
    </section>
  )
}

function filterIssues(issues: Issue[], route: string, query: string): Issue[] {
  const parsed = parseQuery(query)
  return issues.filter((issue) => {
    if (route !== 'all' && issue.page !== route) return false
    const searchText = `${shortTitle(issue)} ${treeName(issue)} ${whereOf(issue)} ${issue.title} ${EXPLAIN[issue.kind].label}`
    return matchesQuery(issue, parsed, searchText)
  })
}
