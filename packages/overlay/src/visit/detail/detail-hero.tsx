/** @jsxImportSource preact */
import { type Fix, formatValue, type Issue, type ThreadFrame } from '@quicktrace/core'
import { InlineText } from '../../panel/inline-text'
import { Value } from '../../panel/parts'
import type { Moment } from '../moments/moments'
import { busyMs } from '../moments/moments'
import { CostLine } from './cost-line'
import { overrunOf, payoffText } from './detail-model'
import { FreezeBar } from './freeze-bar'

interface Props {
  issue: Issue
  issues: Issue[]
  fix: Fix | undefined
  moment: Moment | undefined
  frame: ThreadFrame | undefined
}

export function DetailHero({ issue, issues, fix, moment, frame }: Props) {
  return (
    <div class="qt-dhero">
      {fix ? <InlineText as="p" class="todo" text={fix.action} /> : <p class="todo">{issue.title}</p>}
      <p class="why">
        {moment && frame && `${moment.name} froze the page for ${formatValue(busyMs(frame), 'ms')}. `}
        {fix && `${issue.title}. `}
        {fix?.payoff.value && <span class="payoff">{payoffText(fix)}</span>}
      </p>
      {frame ? <FreezeBar issue={issue} issues={issues} frame={frame} /> : <Measure issue={issue} />}
    </div>
  )
}

function Measure({ issue }: { issue: Issue }) {
  const { over, rest } = overrunOf(issue)
  return (
    <>
      <div class="measure">
        <span class="big">
          <Value issue={issue} />
        </span>
        <span>
          <b class={`over ${issue.severity}`}>{over}</b> {rest}
        </span>
      </div>
      <CostLine issue={issue} />
    </>
  )
}
