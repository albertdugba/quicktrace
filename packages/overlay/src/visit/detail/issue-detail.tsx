/** @jsxImportSource preact */
import { formatIssueForAI, type Issue, primaryLocation } from '@quicktrace/core'
import { useMemo } from 'preact/hooks'
import { openInEditor, shortFile } from '../../actions'
import { Icon } from '../../icons'
import { LearnMore } from '../../panel/inspector/how-to-fix'
import { IssueHeader } from '../../panel/inspector/issue-header'
import { RawData } from '../../panel/inspector/raw-data'
import type { PanelProps } from '../../panel/types'
import { useCopy } from '../../panel/use-copy'
import { CheckSteps } from '../check-steps'
import { DetailHero } from './detail-hero'
import { fixFor } from './detail-model'
import { HowToFix } from './how-to-fix'
import { type IssueAction, withKey } from './issue-keys'
import { useIssueKeys } from './use-issue-keys'
import { WhatHappened } from './what-happened'
import { WhatWeFound } from './what-we-found'

type Props = PanelProps & { issue: Issue; back: boolean }

/** One issue, top to bottom: what and how bad, the moment and the browser's part in it, the cause, the fix, the check. */
export function IssueDetail(props: Props) {
  const fix = useMemo(() => fixFor(props.issues, props.issue), [props.issues, props.issue])
  const { copied, copy } = useCopy()
  const location = primaryLocation(props.issue)

  const run = (action: IssueAction) => {
    if (action === 'show') props.onReveal(props.issue)
    if (action === 'open' && location) openInEditor(location)
    if (action === 'ask') copy(formatIssueForAI(props.issue, props.capabilities))
    if (action === 'check') props.onCheckFix(props.issue)
    if (action === 'ignore') props.onIgnore(props.issue)
  }
  useIssueKeys(run)

  return (
    <div class="qt-inspector qt-detail">
      <IssueHeader {...props} hasPrompt={false} hasCodeActions={false} hasKeys />
      <div class="qt-scroll">
        <DetailHero {...props} />
        <WhatHappened issue={props.issue} />
        <WhatWeFound issue={props.issue} />
        <HowToFix issue={props.issue} fix={fix} />
        <CheckSteps {...props} />
        <RawData issue={props.issue} />
        <LearnMore issue={props.issue} />
      </div>
      <Actions isCopied={copied} location={location} onRun={run} />
    </div>
  )
}

interface ActionsProps {
  isCopied: boolean
  location: ReturnType<typeof primaryLocation>
  onRun: (action: IssueAction) => void
}

/** Always in reach while reading: hand the issue to an agent, or open the code. */
function Actions({ isCopied, location, onRun }: ActionsProps) {
  return (
    <footer class="qt-vactions">
      <button
        type="button"
        class="btn primary"
        data-tip={withKey('Copies a prompt with the evidence for Claude, Codex or any coding agent', 'ask')}
        onClick={() => onRun('ask')}
      >
        {isCopied ? <Icon.check /> : <Icon.copy />}
        {isCopied ? 'Copied: paste it to your agent' : 'Ask your agent to fix it'}
      </button>
      {location && (
        <button
          type="button"
          class="btn secondary"
          data-tip={withKey('Open in your editor', 'open')}
          onClick={() => onRun('open')}
        >
          <Icon.code />
          <span class="label">
            Open {shortFile(location.file)}:{location.line}
          </span>
        </button>
      )}
    </footer>
  )
}
