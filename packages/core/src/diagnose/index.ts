import type { Issue, IssueKind } from '@quicktrace/protocol'
import { diagnoseSlowInteraction } from './interaction'
import {
  diagnoseHeavyResource,
  diagnoseLayoutShift,
  diagnoseOversizedImage,
  diagnoseRenderBlocking,
  diagnoseSlowLcp,
} from './loading'
import { diagnoseForcedReflow } from './reflow'
import { diagnoseLongFrame, diagnoseSlowRender } from './render'
import type { Finding } from './shared'

export type { Finding } from './shared'

const BY_KIND: Record<IssueKind, (issue: Issue) => Finding[]> = {
  'slow-interaction': diagnoseSlowInteraction,
  'forced-reflow': diagnoseForcedReflow,
  'long-frame': diagnoseLongFrame,
  'slow-render': diagnoseSlowRender,
  'layout-shift': diagnoseLayoutShift,
  'slow-lcp': diagnoseSlowLcp,
  'heavy-resource': diagnoseHeavyResource,
  'oversized-image': diagnoseOversizedImage,
  'render-blocking': diagnoseRenderBlocking,
}

/**
 * Plain-language findings for one issue, built only from what was measured:
 * which code, how much time, which part of the work, which elements. These are
 * the specifics; the generic advice in EXPLAIN comes after them.
 *
 * Code and identifiers are wrapped in backticks so the panel can style them
 * and the AI prompt keeps them as code.
 */
export function diagnose(issue: Issue): Finding[] {
  return BY_KIND[issue.kind](issue).filter(Boolean)
}
