/** @jsxImportSource preact */

import type { Fix } from '@quicktrace/core'
import { shortFile } from '../actions'
import { Mini } from '../mini'
import { InlineText } from './inline-text'
import { fileName } from './issue-names'
import type { PanelProps } from './types'

type FixListProps = PanelProps & { fixes: Fix[]; onKey: (event: KeyboardEvent) => void }

/** The default list: what to do, most worth doing first, each with a tiny picture of the problem. */
export function FixList(props: FixListProps) {
  const { fixes } = props
  const first = fixes.filter((fix) => fix.severity === 'poor')
  const later = fixes.filter((fix) => fix.severity !== 'poor')
  const top = fixes[0]

  return (
    <div
      class="qt-tree qt-fixes"
      role="listbox"
      tabIndex={0}
      onKeyDown={props.onKey}
      onMouseLeave={() => props.onHover(null)}
    >
      {top && (
        <div class="qt-fixhead">
          <div class="big">
            {fixes.length} {fixes.length === 1 ? 'fix' : 'fixes'} would speed up{' '}
            {props.scope === 'all' ? 'this app' : 'this page'}
          </div>
          <div class="sub">
            Biggest win: <b>{top.payoff.value}</b>
            {top.payoff.per ? ` ${top.payoff.per}` : ''}
          </div>
        </div>
      )}
      {first.length > 0 && <FixSection {...props} title="Fix first" fixes={first} />}
      {later.length > 0 && <FixSection {...props} title="Worth a look" fixes={later} />}
    </div>
  )
}

type FixSectionProps = PanelProps & { title: string; fixes: Fix[] }

function FixSection(props: FixSectionProps) {
  return (
    <>
      <div class="qt-fixsect">
        <span>{props.title}</span>
        <span class="num">{props.fixes.length}</span>
      </div>
      {props.fixes.map((fix) => (
        <FixRow fix={fix} {...props} />
      ))}
    </>
  )
}

/** One fix: what to do, where, why, and what it buys. */
export function FixRow({ fix, selected, onSelect, onHover, scope }: PanelProps & { fix: Fix }) {
  const isSelected = !!selected && fix.issues.some((issue) => issue.id === selected.id)
  const where = fixLocation(fix)
  return (
    <button
      type="button"
      class={`qt-fix ${fix.severity}${isSelected ? ' selected' : ''}`}
      role="option"
      aria-selected={isSelected}
      onClick={() => onSelect(fix.primary)}
      onMouseEnter={() => onHover(fix.primary)}
      title={fix.primary.title}
    >
      <span class="mini">
        <Mini issue={fix.primary} />
      </span>
      <span class="tx">
        <InlineText class="t" text={fix.action} />
        <span class="s">
          {where && <span class="mono">{where}</span>}
          {where && ' · '}
          {fix.why}
          {scope === 'all' && ` · ${fix.primary.page}`}
        </span>
      </span>
      <span class="pay">
        <b class="num">
          {fix.payoff.estimate ? '≈' : ''}
          {fix.payoff.value}
        </b>
        {fix.payoff.per && <i>{fix.payoff.per}</i>}
        {fix.issues.length > 1 && <span class="merged">fixes {fix.issues.length} issues</span>}
      </span>
    </button>
  )
}

function fixLocation(fix: Fix): string | undefined {
  if (fix.where) return `${shortFile(fix.where.file)}:${fix.where.line}`
  if (fix.primary.resourceURL) return fileName(fix.primary.resourceURL)
  return undefined
}
