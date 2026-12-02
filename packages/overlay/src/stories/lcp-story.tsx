/** @jsxImportSource preact */

import type { Issue } from '@quicktrace/core'
import { ms, num } from './measure'
import { Code, Steps, type Tone, Track } from './primitives'

export function LcpStory({ issue }: { issue: Issue }) {
  const ttfb = num(issue, 'ttfb')
  const load = issue.details.isImage ? num(issue, 'resourceLoad') : 0
  const rest = Math.max(0, issue.value - ttfb - load)
  const budget = issue.threshold.needsImprovement
  const label = issue.element?.label ?? 'The largest element'
  return (
    <>
      <Track
        segs={[
          { ms: ttfb, label: 'Server', tone: 'quiet' },
          { ms: load, label: 'Image download', tone: 'mid' },
          { ms: rest, label: 'Waiting to render', tone: 'bad' },
        ]}
        total={Math.max(issue.value, budget) * 1.04}
        budget={budget}
        start="Navigation"
        end="Largest paint"
      />
      <Steps
        steps={[
          { text: 'The page started loading', at: '0ms' },
          ttfb > 0 && { text: 'The server sent the first byte', at: ms(ttfb) },
          load > 0 && { text: 'The image downloaded', at: `+${ms(load)}`, tone: 'mid' as Tone },
          {
            text: <>Then nothing big appeared for {ms(rest)}: rendering waited on code or data</>,
            at: `+${ms(rest)}`,
            tone: 'bad',
          },
          {
            text: (
              <>
                <Code>{label}</Code> finally painted
              </>
            ),
            at: ms(issue.value),
          },
        ]}
      />
    </>
  )
}
