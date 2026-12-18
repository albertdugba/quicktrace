/** @jsxImportSource preact */
import { useState } from 'preact/hooks'
import { BucketHeader } from './bucket-header'
import type { Bucket, GroupBy } from './tree-model'
import { TreeRow } from './tree-row'
import type { PanelProps } from './types'

type Props = PanelProps & { buckets: Bucket[]; view: GroupBy; route: string; onKey: (event: KeyboardEvent) => void }

/** The Kind and Component views: collapsible groups of issues. */
export function GroupedList(props: Props) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  const toggle = (key: string) => {
    const next = new Set(collapsed)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    setCollapsed(next)
  }

  return (
    <div class="qt-tree" role="tree" tabIndex={0} onKeyDown={props.onKey} onMouseLeave={() => props.onHover(null)}>
      {props.buckets.map((bucket) => {
        const open = !collapsed.has(bucket.key)
        return (
          <div key={bucket.key} role="group" class={`qt-bucket${open ? ' open' : ''}`}>
            <BucketHeader bucket={bucket} view={props.view} open={open} onToggle={() => toggle(bucket.key)} />
            {open &&
              bucket.rows.map(({ issue, more }) => (
                <TreeRow
                  key={issue.id}
                  {...props}
                  issue={issue}
                  more={more}
                  showPage={props.route === 'all'}
                  view={props.view}
                />
              ))}
          </div>
        )
      })}
    </div>
  )
}
