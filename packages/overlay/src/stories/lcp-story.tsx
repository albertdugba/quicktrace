/** @jsxImportSource preact */

import type { Issue } from '@quicktrace/core'
import { formatDuration, numeric } from './measure'
import { Code, Steps, type Tone, Track } from './primitives'

export function LcpStory({ issue }: { issue: Issue }) {
  const ttfb = numeric(issue, 'ttfb')
  const load = issue.details.isImage ? numeric(issue, 'resourceLoad') : 0
  const rest = Math.max(0, issue.value - ttfb - load)
  const budget = issue.threshold.needsImprovement
  const label = issue.element?.label ?? 'The largest element'

  return (
    <>
      <Track
        segments={[
          { duration: ttfb, label: 'Server', tone: 'quiet' },
          { duration: load, label: 'Image download', tone: 'mid' },
          { duration: rest, label: 'Waiting to render', tone: 'bad' },
        ]}
        total={Math.max(issue.value, budget) * 1.04}
        budget={budget}
        start="Navigation"
        end="Largest paint"
      />
      <Steps
        steps={[
          { text: 'The page started loading', at: '0ms' },
          ttfb > 0 && { text: 'The server sent the first byte', at: formatDuration(ttfb) },
          load > 0 && { text: 'The image downloaded', at: `+${formatDuration(load)}`, tone: 'mid' as Tone },
          {
            text: <>Then nothing big appeared for {formatDuration(rest)}: rendering waited on code or data</>,
            at: `+${formatDuration(rest)}`,
            tone: 'bad',
          },
          {
            text: (
              <>
                <Code>{label}</Code> finally painted
              </>
            ),
            at: formatDuration(issue.value),
          },
        ]}
      />
    </>
  )
}
