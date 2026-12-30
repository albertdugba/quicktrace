/** @jsxImportSource preact */
import { type Fix, formatIssueForAI, type Issue, primaryLocation } from '@quicktrace/core'
import { openInEditor } from '../../actions'
import { IssueHeader } from '../../panel/inspector/issue-header'
import type { PanelProps } from '../../panel/types'
import { useCopy } from '../../panel/use-copy'
import { freezeAround, type Moment } from '../moments/moments'
import { AlsoClears } from './also-clears'
import { CodeExcerpt } from './code-excerpt'
import { DetailHero } from './detail-hero'
import { Evidence } from './evidence'
import { FixActions } from './fix-actions'
import type { IssueAction } from './issue-keys'
import { useIssueKeys } from './use-issue-keys'

type Props = PanelProps & { issue: Issue; fix?: Fix; moment?: Moment; back: boolean }

export function IssueDetail(props: Props) {
  const { issue, fix } = props
  const { copied, copy } = useCopy()
  const location = primaryLocation(issue)
  const check = props.fixChecks.find((candidate) => candidate.id === issue.id)

  const run = (action: IssueAction) => {
    if (action === 'show') props.onReveal(issue)
    if (action === 'open' && location) openInEditor(location)
    if (action === 'ask') copy(formatIssueForAI(issue, props.capabilities))
    if (action === 'check') props.onCheckFix(issue)
    if (action === 'ignore') props.onIgnore(issue)
  }
  useIssueKeys(run)

  return (
    <div class="qt-inspector qt-detail">
      <IssueHeader {...props} hasPrompt={false} hasCodeActions={false} hasKeys />
      <div class="qt-scroll">
        <DetailHero
          issue={issue}
          issues={props.issues}
          fix={fix}
          moment={props.moment}
          frame={freezeAround(issue, props.frames)}
        />
        <CodeExcerpt issue={issue} />
        <AlsoClears issue={issue} fix={fix} onSelect={props.onSelect} />
        <Evidence issue={issue} />
      </div>
      <FixActions isCopied={copied} location={location} check={check} onRun={run} />
    </div>
  )
}
