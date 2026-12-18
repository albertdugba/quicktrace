/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import { numeric } from './measure'
import { Code, Steps, type StoryStep } from './primitives'

const bare = (label = '') => label.replace(/^<[^>]+>\s*/, '')

interface ShiftNames {
  moved: string
  culprit: string | undefined
}

/** Name components when they differ; within one component, name the elements. */
function shiftNames(issue: Issue): ShiftNames {
  const isSameComponent = !!issue.culprit?.component && issue.culprit.component === issue.element?.component
  const movedComponent = !isSameComponent && issue.element?.component
  const culpritComponent = !isSameComponent && issue.culprit?.component

  const moved = movedComponent ? `<${movedComponent}>` : bare(issue.element?.label) || 'Content'

  if (!issue.culprit) return { moved, culprit: undefined }

  return { moved, culprit: culpritComponent ? `<${culpritComponent}>` : bare(issue.culprit.label) }
}

// The inserted block's height on screen tracks the real move, within what fits.
const pushHeight = (verticalMove: number) => Math.min(46, Math.max(10, Math.abs(verticalMove) / 6))

function BeforeAfter({ names, verticalMove }: { names: ShiftNames; verticalMove: number }) {
  const direction = verticalMove >= 0 ? 'down' : 'up'

  return (
    <div class="qt-shift">
      <figure>
        <div class="screen">
          <span class="bar" />
          <span class="block moved">{names.moved}</span>
          <span class="block" />
        </div>
        <figcaption>Before</figcaption>
      </figure>
      <span class="arrow" aria-hidden="true" />
      <figure>
        <div class="screen">
          <span class="bar" />
          <span class="block inserted" style={{ height: `${pushHeight(verticalMove)}px` }}>
            {names.culprit ?? '?'}
          </span>
          <span class="block moved shifted">{names.moved}</span>
        </div>
        <figcaption>
          After{' '}
          <span class="num">
            · {Math.abs(verticalMove)}px {direction}
          </span>
        </figcaption>
      </figure>
    </div>
  )
}

function causeStep(issue: Issue, culprit: string | undefined): StoryStep {
  const at = `${numeric(issue, 'atMs')}ms`
  if (!culprit) return { text: 'Something above it changed size or appeared', at, tone: 'bad' }

  return {
    text: (
      <>
        <Code>{culprit}</Code> was inserted above it, with no space reserved
      </>
    ),
    at,
    tone: 'bad',
  }
}

export function ShiftStory({ issue }: { issue: Issue }) {
  const verticalMove = numeric(issue, 'verticalMovePx')
  const names = shiftNames(issue)

  return (
    <>
      <BeforeAfter names={names} verticalMove={verticalMove} />
      <Steps
        steps={[
          {
            text: (
              <>
                <Code>{names.moved}</Code> was painted and readable
              </>
            ),
            at: '0ms',
          },
          causeStep(issue, names.culprit),
          {
            text: (
              <>
                It jumped {Math.abs(verticalMove)}px; layout shift score <strong>{issue.value}</strong>
              </>
            ),
          },
        ]}
      />
    </>
  )
}
