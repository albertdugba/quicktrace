/** @jsxImportSource preact */
import { ElementView } from '../panel/element-view'
import { Nothing } from '../panel/panel'
import type { PanelProps } from '../panel/types'
import { IssueDetail } from './detail/issue-detail'
import type { Moment } from './moments/moments'
import { ProofView } from './moments/proof-view'
import type { Shown } from './moments/shown'

type Props = PanelProps & { shown: Shown | undefined; moments: Moment[]; back: boolean }

export function VisitInspector({ shown, moments, ...props }: Props) {
  if (shown?.type === 'fix') return <IssueDetail key={shown.issue.id} {...props} {...shown} />
  if (shown?.type === 'proof') return <ProofView {...props} check={shown.check} moments={moments} />
  if (shown?.type === 'element' && props.focusedElement)
    return <ElementView {...props} element={props.focusedElement} />
  return <Nothing count={0} />
}
