/** @jsxImportSource preact */

import type { Issue } from '@quicktrace/core'
import { culpritFn, ms, num } from './measure'
import { Code, Steps, Track } from './primitives'

export function ReflowStory({ issue }: { issue: Issue }) {
  const reads = num(issue, 'layoutReads')
  const via = String(issue.details.readVia ?? 'offsetHeight')
    .split(',')[0]!
    .trim()
  const fn = culpritFn(issue)
  if (!reads) {
    // Frame-level detection: we know how much of the script was forced layout, not each read.
    const script = num(issue, 'scriptDuration')
    return (
      <>
        <Track
          segs={[
            { ms: issue.value, label: 'Forced layout', tone: 'bad' },
            { ms: Math.max(0, script - issue.value), label: 'Script', tone: 'quiet' },
          ]}
          total={Math.max(script, issue.value)}
          start={fn ?? 'Script'}
          end={ms(script)}
        />
        <Steps
          steps={[
            {
              text: fn ? (
                <>
                  <Code>{fn}</Code> changed the page, then read its layout
                </>
              ) : (
                'A script changed the page, then read its layout'
              ),
              at: '0ms',
            },
            { text: 'The browser had to stop and calculate layout synchronously', at: ms(issue.value), tone: 'bad' },
            { text: 'Repeat it once more and Quicktrace will capture the exact line' },
          ]}
        />
      </>
    )
  }
  const cycles = Math.min(7, reads)
  return (
    <>
      <div class="qt-saw" role="img" aria-label="Write, read and layout repeating">
        <div class="row">
          <span class="row-label">Now</span>
          <div class="cells">
            {Array.from({ length: cycles }, (_, i) => (
              <>
                <span class="w" style={{ animationDelay: `${i * 70}ms` }}>
                  W
                </span>
                <span class="l" style={{ animationDelay: `${i * 70 + 35}ms` }}>
                  R
                </span>
              </>
            ))}
            <span class="more num">× {reads.toLocaleString()}</span>
          </div>
        </div>
        <div class="row">
          <span class="row-label">Batched</span>
          <div class="cells">
            <span class="r">R</span>
            <span class="r">R</span>
            <span class="dots">…</span>
            <span class="w">W</span>
            <span class="w">W</span>
            <span class="dots">…</span>
            <span class="more num">1 layout</span>
          </div>
        </div>
      </div>
      <div class="qt-saw-legend">
        <span>
          <i class="w" /> write style
        </span>
        <span>
          <i class="l" /> read → forced layout
        </span>
      </div>
      <Steps
        steps={[
          {
            text: fn ? (
              <>
                <Code>{fn}</Code> changed an element's style
              </>
            ) : (
              "Code changed an element's style"
            ),
          },
          {
            text: (
              <>
                Then read <Code>{via}</Code>, so the browser recalculated layout on the spot
              </>
            ),
            tone: 'bad',
          },
          {
            text: (
              <>
                That happened <strong>{reads.toLocaleString()} times</strong>, about{' '}
                {num(issue, 'avgReadMs').toFixed(2)}ms each
              </>
            ),
            at: ms(issue.value),
            tone: 'bad',
          },
          { text: 'Read everything first, then write: one layout instead of thousands' },
        ]}
      />
    </>
  )
}
