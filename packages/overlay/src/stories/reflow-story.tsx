/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { culpritFunction, formatDuration, numeric } from './measure'
import { Code, Steps, Track, withCulprit } from './primitives'
import { ReflowSawtooth } from './reflow/reflow-sawtooth'

interface ReflowStoryProps {
  issue: Issue
  culprit: string | undefined
}

/** The first API the code read layout through: `offsetHeight`. */
const firstReadAPI = (issue: Issue) =>
  String(issue.details.readVia ?? 'offsetHeight')
    .split(',')[0]!
    .trim()

/** Frame-level detection: we know how much of the script was forced layout, not each read. */
function RoughReflowStory({ issue, culprit }: ReflowStoryProps) {
  const script = numeric(issue, 'scriptDuration')

  return (
    <>
      <Track
        segments={[
          { duration: issue.value, label: 'Forced layout', tone: 'bad' },
          { duration: Math.max(0, script - issue.value), label: 'Script', tone: 'quiet' },
        ]}
        total={Math.max(script, issue.value)}
        start={culprit ?? 'Script'}
        end={formatDuration(script)}
      />
      <Steps
        steps={[
          {
            text: withCulprit(
              culprit,
              'changed the page, then read its layout',
              'A script changed the page, then read its layout',
            ),
            at: '0ms',
          },
          {
            text: 'The browser had to stop and calculate layout synchronously',
            at: formatDuration(issue.value),
            tone: 'bad',
          },
          { text: 'Repeat it once more and Quicktrace will capture the exact line' },
        ]}
      />
    </>
  )
}

/** Line-level detection: every slow read was timed, so the count and the API are known. */
function ExactReflowStory({ issue, culprit, reads }: ReflowStoryProps & { reads: number }) {
  return (
    <>
      <ReflowSawtooth reads={reads} />
      <Steps
        steps={[
          { text: withCulprit(culprit, "changes an element's style", "Code changes an element's style") },
          {
            text: (
              <>
                then reads <Code>{firstReadAPI(issue)}</Code>, so the browser lays out the page on the spot
              </>
            ),
            tone: 'bad',
          },
          {
            text: `and repeats that ${reads.toLocaleString('en-US')} times in one go`,
            at: formatDuration(issue.value),
            tone: 'bad',
          },
        ]}
      />
    </>
  )
}

export function ReflowStory({ issue }: { issue: Issue }) {
  const reads = numeric(issue, 'layoutReads')
  const culprit = culpritFunction(issue)

  if (!reads) return <RoughReflowStory issue={issue} culprit={culprit} />

  return <ExactReflowStory issue={issue} culprit={culprit} reads={reads} />
}
