/** @jsxImportSource preact */
import { diagnose, type Issue } from '@quicktrace/core'
import { Story } from '../stories/story'
import { AlsoFixes } from './inspector/also-fixes'
import { Findings } from './inspector/findings'
import { HowToFix, LearnMore } from './inspector/how-to-fix'
import { IssueHeader } from './inspector/issue-header'
import { IssueHero } from './inspector/issue-hero'
import { RawData } from './inspector/raw-data'
import { WhereSection } from './inspector/where-section'
import type { PanelProps } from './types'

type IssueInspectorProps = PanelProps & { issue: Issue; back: boolean }

/** One issue, answer first: headline and value, the story, findings, where, how to fix, then raw data. */
export function IssueInspector(props: IssueInspectorProps) {
  const { issue } = props
  return (
    <div class="qt-inspector">
      <IssueHeader {...props} />
      <div class="qt-scroll">
        <IssueHero issue={issue} />
        <AlsoFixes {...props} />
        <Story issue={issue} />
        <Findings findings={diagnose(issue)} />
        <WhereSection issue={issue} />
        <HowToFix issue={issue} />
        <RawData issue={issue} />
        <LearnMore issue={issue} />
      </div>
    </div>
  )
}
