/** @jsxImportSource preact */
import { formatValue } from '@quicktrace/core'
import { Icon, IssueIcon } from '../icons'
import { KIND_COLOR } from '../theme'
import { shortTitle, treeName } from './issue-names'
import { type Bucket, type GroupBy, severityCounts } from './tree-model'

interface Props {
  bucket: Bucket
  view: GroupBy
  open: boolean
  onToggle: () => void
}

export function BucketHeader({ bucket, view, open, onToggle }: Props) {
  const { poor, warn } = severityCounts(bucket.rows)
  const worst = bucket.rows[0]!.issue
  const isComponent = bucket.label.startsWith('<')

  return (
    <button type="button" class="qt-group" aria-expanded={open} onClick={onToggle}>
      <span class={`caret${open ? ' open' : ''}`}>
        <Icon.caret />
      </span>
      <BucketIcon bucket={bucket} isComponent={isComponent} />
      <span class={`glabel${isComponent ? ' mono comp' : ''}`}>{bucket.label}</span>
      {bucket.sub && open && <span class="gsub mono">{bucket.sub}</span>}
      {!open && (
        <span class="gpeek">
          {view === 'kind' ? treeName(worst) : shortTitle(worst)} · {formatValue(worst.value, worst.unit)}
        </span>
      )}
      <span class="pips num" role="img" aria-label={`${poor} poor, ${warn} need improvement`}>
        {poor > 0 && <Pip severity="poor" count={poor} />}
        {warn > 0 && <Pip severity="needs-improvement" count={warn} />}
      </span>
    </button>
  )
}

interface BucketIconProps {
  bucket: Bucket
  isComponent: boolean
}

function BucketIcon({ bucket, isComponent }: BucketIconProps) {
  if (bucket.kind) {
    return (
      <span class="tile" style={{ '--k': KIND_COLOR[bucket.kind] }}>
        <IssueIcon issue={bucket.rows[0]!.issue} />
      </span>
    )
  }
  if (isComponent) {
    return (
      <span class="tile comp">
        <Icon.component />
      </span>
    )
  }
  const isPage = bucket.key === 'page'

  return <span class={`tile ${isPage ? 'net' : 'file'}`}>{isPage ? <Icon.globe /> : <Icon.file />}</span>
}

interface PipProps {
  severity: 'poor' | 'needs-improvement'
  count: number
}

function Pip({ severity, count }: PipProps) {
  return (
    <span class={`pip ${severity}`}>
      <i />
      {count}
    </span>
  )
}
