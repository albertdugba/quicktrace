/** @jsxImportSource preact */
import { diagnose, type Issue } from '@quicktrace/core'
import { Icon } from '../../icons'
import { InlineText } from '../../panel/inline-text'
import { LearnMore } from '../../panel/inspector/how-to-fix'
import { RawBlocks } from '../../panel/inspector/raw-data'
import { Section } from '../../panel/parts'
import { tipsFor } from './detail-model'
import { WhatHappened } from './what-happened'

export function Evidence({ issue }: { issue: Issue }) {
  const findings = diagnose(issue)
  const otherTips = tipsFor(issue).slice(1)
  return (
    <details class="qt-evidence">
      <summary>
        <Icon.chevronRight />
        The evidence
        <span class="meta">what happened, other fixes, raw data</span>
      </summary>
      <WhatHappened issue={issue} />
      {findings.length > 0 && (
        <Section title="What we found">
          <ul class="qt-findings">
            {findings.map((finding) =>
              typeof finding === 'string' ? (
                <InlineText key={finding} as="li" text={finding} />
              ) : (
                <li key={finding.text}>
                  <InlineText text={finding.text} />
                  <ul class="qt-finding-items">
                    {finding.items.map((item) => (
                      <InlineText key={item} as="li" text={item} />
                    ))}
                  </ul>
                </li>
              ),
            )}
          </ul>
        </Section>
      )}
      {otherTips.length > 0 && (
        <Section title="Other ways to fix it">
          <ul class="qt-dtips">
            {otherTips.map((tip) => (
              <InlineText key={tip} as="li" text={tip} />
            ))}
          </ul>
        </Section>
      )}
      <Section title="Raw data">
        <div class="qt-raw">
          <RawBlocks issue={issue} />
        </div>
      </Section>
      <LearnMore issue={issue} />
    </details>
  )
}
