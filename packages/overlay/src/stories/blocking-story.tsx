/** @jsxImportSource preact */

import type { Issue } from '@quicktrace/core'
import { fileOf, formatDuration } from './measure'
import { Code, Steps } from './primitives'

export function BlockingStory({ issue }: { issue: Issue }) {
  const file = fileOf(issue.resourceURL)
  return (
    <>
      <div class="qt-blank">
        <span class="blank" style={{ width: '72%' }}>
          <span class="seg-label">Blank screen</span>
        </span>
        <span class="painted">
          <span class="seg-label">Paint</span>
        </span>
      </div>
      <div class="qt-track-ends">
        <span>HTML arrives</span>
        <span class="num">
          {file} arrives · {formatDuration(issue.value)}
        </span>
      </div>
      <Steps
        steps={[
          {
            text: (
              <>
                The HTML asked for <Code>{file}</Code> in the &lt;head&gt;
              </>
            ),
            at: '0ms',
          },
          {
            text: (
              <>
                The browser paints nothing until it arrives: <strong>{formatDuration(issue.value)}</strong> of blank
                screen
              </>
            ),
            tone: 'bad',
          },
          { text: 'Inline the critical CSS, and load the rest without blocking' },
        ]}
      />
    </>
  )
}
