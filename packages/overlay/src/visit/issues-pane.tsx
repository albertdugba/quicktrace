/** @jsxImportSource preact */
import { useState } from 'preact/hooks'
import { Icon } from '../icons'
import { Empty } from '../panel/empty'
import { nextSelection } from '../panel/tree-model'
import type { PanelProps } from '../panel/types'
import type { Arrival } from './arrivals'
import { ComponentTreeView } from './component-tree-view'
import { groupIssues, visibleIssues } from './issue-groups'
import { IssueRows } from './issue-rows'
import { useArrivals } from './use-arrivals'

type Tab = 'issues' | 'components'

const TAB_KEY = 'quicktrace:visitTab'

interface Props extends PanelProps {
  route: string
  query: string
  onQuery: (query: string) => void
}

/** The left pane: issues grouped by what went wrong, or by component. */
export function IssuesPane(props: Props) {
  const [tab, setTab] = useState<Tab>(() => (localStorage.getItem(TAB_KEY) as Tab) || 'issues')
  const groups = groupIssues(props.issues, props.fixChecks, props.route)
  const visible = visibleIssues(groups)
  const isFiltered = props.query.trim() !== ''
  const arrivals = useArrivals(props.issues)
  const freshCount = [...arrivals.values()].filter((arrival) => arrival === 'new').length

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return

    event.preventDefault()
    const next = nextSelection(visible, props.selected?.id, event.key)

    if (next) props.onSelect(next)
  }
  const choose = (next: Tab) => {
    setTab(next)
    localStorage.setItem(TAB_KEY, next)
  }

  return (
    <>
      <div class="qt-vtabs" role="tablist">
        <TabButton tab="issues" current={tab} onChoose={choose} count={props.issues.length} fresh={freshCount}>
          Issues
        </TabButton>
        <TabButton tab="components" current={tab} onChoose={choose}>
          Components
        </TabButton>
        <label
          class="tb-search"
          data-tip="Text or /regex/, or narrow with kind:reflow file:Card component:Grid is:poor"
        >
          <Icon.search />
          <input
            type="search"
            placeholder="Filter"
            aria-label="Filter issues: text, /regex/, or kind:, file:, component:, page: and is:poor"
            value={props.query}
            onInput={(event) => props.onQuery((event.target as HTMLInputElement).value)}
            spellcheck={false}
          />
        </label>
      </div>
      <Body {...props} tab={tab} groups={groups} isFiltered={isFiltered} arrivals={arrivals} onKey={onKey} />
    </>
  )
}

type BodyProps = Props & {
  tab: Tab
  groups: ReturnType<typeof groupIssues>
  isFiltered: boolean
  arrivals: ReadonlyMap<string, Arrival>
  onKey: (event: KeyboardEvent) => void
}

function Body(props: BodyProps) {
  if (props.groups.length === 0)
    return props.isFiltered ? <div class="qt-none">No issues match.</div> : <Empty route={props.route} />
  if (props.tab === 'issues') return <IssueRows {...props} groups={props.groups} />
  return <ComponentTreeView {...props} />
}

interface TabButtonProps {
  tab: Tab
  current: Tab
  count?: number
  /** Issues that arrived in the last moment. */
  fresh?: number
  onChoose: (tab: Tab) => void
  children: string
}

function TabButton(props: TabButtonProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={props.tab === props.current}
      class={props.tab === props.current ? 'on' : undefined}
      onClick={() => props.onChoose(props.tab)}
    >
      {props.children}
      {props.count !== undefined && <span class="count">{props.count}</span>}
      {!!props.fresh && (
        <span class="fresh">
          +{props.fresh}
          <span class="qt-sr"> new</span>
        </span>
      )}
    </button>
  )
}
