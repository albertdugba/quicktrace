/** @jsxImportSource preact */

import { formatValue, type Issue } from '@quicktrace/core'
import { fileOf, formatDuration, numeric } from './measure'
import { Code, Steps, Track } from './primitives'

export function HeavyStory({ issue }: { issue: Issue }) {
  const budget = issue.threshold.needsImprovement
  const poor = issue.threshold.poor
  // Slow 4G as used by Lighthouse: about 1.6 Mbps down.
  const slow4g = (issue.value * 8) / 1_600_000

  return (
    <>
      <Track
        segments={[
          { duration: Math.min(issue.value, budget), label: 'Budget', tone: 'quiet' },
          { duration: Math.max(0, issue.value - budget), label: 'Over budget', tone: 'bad' },
        ]}
        total={Math.max(issue.value, poor) * 1.04}
        budget={budget}
        start="0"
        end={formatValue(issue.value, 'bytes')}
      />
      <Steps
        steps={[
          {
            text: (
              <>
                <Code>{fileOf(issue.resourceURL)}</Code> weighs {formatValue(issue.value, 'bytes')}
              </>
            ),
            tone: 'bad',
          },
          {
            text: 'Here it loaded quickly: the dev server is on your machine',
            at: formatDuration(numeric(issue, 'loadMs')),
          },
          {
            text: (
              <>
                On a slow 4G phone that's about <strong>{slow4g.toFixed(1)}s</strong> of downloading
              </>
            ),
            at: `${slow4g.toFixed(1)}s`,
            tone: 'bad',
          },
        ]}
      />
    </>
  )
}
