/** @jsxImportSource preact */

import type { Issue, IssueKind } from '@quicktrace/core'
import type { ComponentChildren, JSX } from 'preact'
import { BlockingStory } from './blocking-story'
import { HeavyStory } from './heavy-story'
import { InteractionStory } from './interaction-story'
import { LcpStory } from './lcp-story'
import { LongFrameStory } from './long-frame-story'
import { OversizedStory } from './oversized-story'
import { ReflowStory } from './reflow-story'
import { RenderStory } from './render-story'
import { ShiftStory } from './shift-story'

interface StoryProps {
  issue: Issue
  title?: string
  /** Leave out the section and its heading, for a pane that labels the story itself. */
  isBare?: boolean
}

/**
 * "What happened", told as a short sequence over a diagram drawn to scale.
 * Neutral tones for normal work; the severity colour only on the part that
 * went wrong, so the eye lands on the problem first.
 */
export function Story({ issue, title = 'What happened', isBare }: StoryProps) {
  const body = storyFor(issue)
  if (!body) return null
  if (isBare) return <div class={`qt-story ${issue.severity}`}>{body}</div>
  return (
    <section class={`qt-section qt-story ${issue.severity}`}>
      <h4>{title}</h4>
      {body}
    </section>
  )
}

const STORIES: Record<IssueKind, (props: { issue: Issue }) => JSX.Element | null> = {
  'slow-interaction': InteractionStory,
  'long-frame': LongFrameStory,
  'slow-render': RenderStory,
  'forced-reflow': ReflowStory,
  'layout-shift': ShiftStory,
  'oversized-image': OversizedStory,
  'heavy-resource': HeavyStory,
  'slow-lcp': LcpStory,
  'render-blocking': BlockingStory,
}

function storyFor(issue: Issue): ComponentChildren | null {
  const KindStory = STORIES[issue.kind]
  return <KindStory issue={issue} />
}
