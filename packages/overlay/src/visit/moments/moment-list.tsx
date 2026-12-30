/** @jsxImportSource preact */
import { formatValue } from '@quicktrace/core'
import type { PanelProps } from '../../panel/types'
import type { Arrival } from '../arrivals'
import { FixRow } from './fix-row'
import type { Moment, MomentCost } from './moments'
import { ProvedRow } from './proved-row'

type Props = PanelProps & {
  moments: Moment[]
  shownId: string | undefined
  arrivals: ReadonlyMap<string, Arrival>
  onKey: (event: KeyboardEvent) => void
  onProof: (id: string) => void
}

export function MomentList(props: Props) {
  const longest = Math.max(1, ...props.moments.map((moment) => moment.cost?.was ?? moment.cost?.ms ?? 0))
  return (
    <div class="qt-moments" role="tree" tabIndex={0} onKeyDown={props.onKey} onMouseLeave={() => props.onHover(null)}>
      {props.moments.map((moment) => (
        <div key={moment.key} role="group" aria-label={moment.name} class="qt-moment">
          <MomentHead moment={moment} longest={longest} />
          {moment.fixes.map((fix) => (
            <FixRow key={fix.primary.id} {...props} fix={fix} />
          ))}
          {moment.proved.map((check) => (
            <ProvedRow key={check.id} check={check} isShown={props.shownId === check.id} onProof={props.onProof} />
          ))}
        </div>
      ))}
    </div>
  )
}

function MomentHead({ moment, longest }: { moment: Moment; longest: number }) {
  const { cost } = moment
  return (
    <div class="head">
      <span class="name">{moment.name}</span>
      {cost && (
        <span class={`cost ${cost.severity}`}>
          {cost.verb} {formatValue(cost.ms, 'ms')}
        </span>
      )}
      <span class="when">
        {moment.when}
        {cost?.was !== undefined && ` · was ${formatValue(cost.was, 'ms')}`}
      </span>
      {cost && <CostBar cost={cost} longest={longest} />}
    </div>
  )
}

function CostBar({ cost, longest }: { cost: MomentCost; longest: number }) {
  const percent = (ms: number) => `${(Math.max(0, ms) / longest) * 100}%`
  return (
    <span class="bar" data-tip={`The grey part is the ${formatValue(cost.budget, 'ms')} budget`}>
      <i style={{ width: percent(Math.min(cost.ms, cost.budget)) }} />
      {cost.ms > cost.budget && <i class={cost.severity} style={{ width: percent(cost.ms - cost.budget) }} />}
      {cost.was !== undefined && <i class="won" style={{ width: percent(cost.was - cost.ms) }} />}
    </span>
  )
}
