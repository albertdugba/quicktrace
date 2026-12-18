/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { ElementView } from '../panel/element-view'
import type { PanelProps } from '../panel/types'
import { IssueDetail } from './detail/issue-detail'
import { PageSummary } from './page-summary'

type Props = PanelProps & { back: boolean; pageIssues: Issue[] }

/** The right pane: the selected issue answer first, or the element picked on the page, or the page's top fixes. */
export function VisitInspector(props: Props) {
  if (props.selected) return <IssueDetail key={props.selected.id} {...props} issue={props.selected} />
  if (props.focusedElement) return <ElementView {...props} element={props.focusedElement} />
  return <PageSummary {...props} />
}
