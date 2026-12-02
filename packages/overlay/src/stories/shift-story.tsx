/** @jsxImportSource preact */

import type { Issue } from '@quicktrace/core'
import { num } from './measure'
import { Code, Steps, type Tone } from './primitives'

export function ShiftStory({ issue }: { issue: Issue }) {
  const dy = num(issue, 'verticalMovePx')
  // Name components when they differ; within one component, name the elements.
  const bare = (label = '') => label.replace(/^<[^>]+>\s*/, '')
  const same = !!issue.culprit?.component && issue.culprit.component === issue.element?.component
  const moved =
    issue.element?.component && !same ? `<${issue.element.component}>` : bare(issue.element?.label) || 'Content'
  const culprit = issue.culprit
    ? issue.culprit.component && !same
      ? `<${issue.culprit.component}>`
      : bare(issue.culprit.label)
    : undefined
  const push = Math.min(46, Math.max(10, Math.abs(dy) / 6))
  return (
    <>
      <div class="qt-shift">
        <figure>
          <div class="screen">
            <span class="bar" />
            <span class="block moved">{moved}</span>
            <span class="block" />
          </div>
          <figcaption>Before</figcaption>
        </figure>
        <span class="arrow" aria-hidden="true" />
        <figure>
          <div class="screen">
            <span class="bar" />
            <span class="block inserted" style={{ height: `${push}px` }}>
              {culprit ?? '?'}
            </span>
            <span class="block moved shifted">{moved}</span>
          </div>
          <figcaption>
            After{' '}
            <span class="num">
              · {Math.abs(dy)}px {dy >= 0 ? 'down' : 'up'}
            </span>
          </figcaption>
        </figure>
      </div>
      <Steps
        steps={[
          {
            text: (
              <>
                <Code>{moved}</Code> was painted and readable
              </>
            ),
            at: '0ms',
          },
          culprit
            ? {
                text: (
                  <>
                    <Code>{culprit}</Code> was inserted above it, with no space reserved
                  </>
                ),
                at: `${num(issue, 'atMs')}ms`,
                tone: 'bad' as Tone,
              }
            : {
                text: 'Something above it changed size or appeared',
                at: `${num(issue, 'atMs')}ms`,
                tone: 'bad' as Tone,
              },
          {
            text: (
              <>
                It jumped {Math.abs(dy)}px; layout shift score <strong>{issue.value}</strong>
              </>
            ),
          },
        ]}
      />
    </>
  )
}
