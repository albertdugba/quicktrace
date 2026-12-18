/** @jsxImportSource preact */
import type { Fix, Issue } from '@quicktrace/core'
import { InlineText } from '../../panel/inline-text'
import { Section } from '../../panel/parts'
import { payoffText, tipsFor } from './detail-model'

/** The specific change for this issue and what it buys, then the general ways to fix its kind that apply here. */
export function HowToFix({ issue, fix }: { issue: Issue; fix: Fix | undefined }) {
  const tips = tipsFor(issue)
  return (
    <Section title="How to fix it">
      {fix && (
        <div class="qt-dfix">
          <InlineText class="action" text={fix.action} />
          <span class="payoff">{payoffText(fix)}</span>
        </div>
      )}
      <ul class="qt-dtips">
        {tips.map((tip) => (
          <InlineText key={tip} as="li" text={tip} />
        ))}
      </ul>
    </Section>
  )
}
