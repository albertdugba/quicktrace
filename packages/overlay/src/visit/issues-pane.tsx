/** @jsxImportSource preact */
import { useState } from 'preact/hooks'
import { Icon } from '../icons'
import { Empty } from '../panel/empty'
import { nextSelection } from '../panel/tree-model'
import type { PanelProps } from '../panel/types'
import type { Arrival } from './arrivals'
import { ComponentTreeView } from './component-tree-view'
import { MomentList } from './moments/moment-list'
import { leadIssues, type Moment } from './moments/moments'
import { useArrivals } from './use-arrivals'

type Tab = 'fixes' | 'components'

const TAB_KEY = 'quicktrace:visitTab'

interface Props extends PanelProps {
  route: string
  query: string
  onQuery: (query: string) => void
  moments: Moment[]
  shownId: string | undefined
  onProof: (id: string) => void
}

/** The left pane: the visit's moments with their fixes, or the page by component. */
export function IssuesPane(props: Props) {
  const [tab, setTab] = useState<Tab>(() => (localStorage.getItem(TAB_KEY) === 'components' ? 'components' : 'fixes'))
  const leads = leadIssues(props.moments)
  const isFiltered = props.query.trim() !== ''
  const arrivals = useArrivals(props.issues)
  const freshCount = leads.filter((issue) => arrivals.get(issue.id) === 'new').length

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return

    event.preventDefault()
    const next = nextSelection(leads, leadIdOf(props), event.key)

    if (next) props.onSelect(next)
  }
  const choose = (next: Tab) => {
    setTab(next)
    localStorage.setItem(TAB_KEY, next)
  }

  return (
    <>
      <div class="qt-vtabs" role="tablist">
        <TabButton tab="fixes" current={tab} onChoose={choose} count={leads.length} fresh={freshCount}>
          Fixes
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
      <Body {...props} tab={tab} isFiltered={isFiltered} arrivals={arrivals} onKey={onKey} />
    </>
  )
}

function leadIdOf({ moments, shownId }: Props): string | undefined {
  const fixes = moments.flatMap((moment) => moment.fixes)
  return fixes.find((fix) => fix.issues.some((issue) => issue.id === shownId))?.primary.id
}

type BodyProps = Props & {
  tab: Tab
  isFiltered: boolean
  arrivals: ReadonlyMap<string, Arrival>
  onKey: (event: KeyboardEvent) => void
}

function Body(props: BodyProps) {
  if (props.moments.length === 0)
    return props.isFiltered ? <div class="qt-none">No issues match.</div> : <Empty route={props.route} />
  if (props.tab === 'fixes') return <MomentList {...props} />
  return <ComponentTreeView {...props} />
}

interface TabButtonProps {
  tab: Tab
  current: Tab
  count?: number
  /** Fixes that arrived in the last moment. */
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
