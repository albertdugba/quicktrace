import type { Issue } from '@quicktrace/protocol'

type TimeStamp = (
  label: string,
  start?: number,
  end?: number,
  track?: string,
  trackGroup?: string,
  color?: string,
) => void

/**
 * Draws each issue occurrence on a "Quicktrace" track in the Chrome DevTools
 * Performance panel (console.timeStamp extensibility API). It only shows up
 * while a trace is recording, costs next to nothing otherwise, and lands next
 * to React's own tracks in any trace, including ones an agent records through
 * Chrome DevTools MCP.
 */
export function drawOnTrack(issue: Pick<Issue, 'title' | 'severity' | 'at'>): void {
  if (!issue.at) return

  const timeStamp = console.timeStamp as unknown as TimeStamp | undefined
  if (typeof timeStamp !== 'function') return

  const end = Math.max(issue.at.end, issue.at.start + 1)

  try {
    timeStamp.call(
      console,
      issue.title,
      issue.at.start,
      end,
      'Quicktrace',
      'Quicktrace',
      issue.severity === 'poor' ? 'error' : 'tertiary-dark',
    )
  } catch {
    // Older browsers accept only a label; nothing to draw.
  }
}
