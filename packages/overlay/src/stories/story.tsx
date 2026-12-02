/** @jsxImportSource preact */

import type { Issue } from '@quicktrace/core'
import type { ComponentChildren } from 'preact'
import { BlockingStory } from './blocking-story'
import { HeavyStory } from './heavy-story'
import { InteractionStory } from './interaction-story'
import { LcpStory } from './lcp-story'
import { LongFrameStory } from './long-frame-story'
import { OversizedStory } from './oversized-story'
import { ReflowStory } from './reflow-story'
import { RenderStory } from './render-story'
import { ShiftStory } from './shift-story'

/**
 * "What happened", told as a short sequence over a diagram drawn to scale.
 * Neutral tones for normal work; the severity colour only on the part that
 * went wrong, so the eye lands on the problem first.
 */
export function Story({ issue }: { issue: Issue }) {
  const body = storyFor(issue)
  if (!body) return null
  return (
    <section class={`qt-section qt-story ${issue.severity}`}>
      <h4>What happened</h4>
      {body}
    </section>
  )
}

function storyFor(issue: Issue): ComponentChildren | null {
  switch (issue.kind) {
    case 'slow-interaction':
      return <InteractionStory issue={issue} />
    case 'long-frame':
      return <LongFrameStory issue={issue} />
    case 'slow-render':
      return <RenderStory issue={issue} />
    case 'forced-reflow':
      return <ReflowStory issue={issue} />
    case 'layout-shift':
      return <ShiftStory issue={issue} />
    case 'oversized-image':
      return <OversizedStory issue={issue} />
    case 'heavy-resource':
      return <HeavyStory issue={issue} />
    case 'slow-lcp':
      return <LcpStory issue={issue} />
    case 'render-blocking':
      return <BlockingStory issue={issue} />
  }
}
