/** @jsxImportSource preact */
import type { Issue, IssueKind } from '@quicktrace/core'
import type { JSX } from 'preact'
import { IconFrame } from './icon-frame'
import { ResourceIcon } from './resource-icon'

/*
 * One icon language: 24px grid, 1.6 stroke, round caps, rendered at 16px.
 * Geometry follows Lucide (ISC licence, https://lucide.dev) so the set stays
 * consistent; a few marks (layout shift, oversized image) are drawn to match.
 */
const Frame = IconFrame

export const Icon = {
  /** React DevTools' "select an element" mark: a cursor over a frame. */
  select: () => (
    <Frame>
      <path d="M12.03 12.68a.5.5 0 0 1 .65-.65l9 3.5a.5.5 0 0 1-.03.94l-3.45 1.07a1 1 0 0 0-.66.66l-1.07 3.44a.5.5 0 0 1-.94.03z" />
      <path d="M21 11V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6" />
    </Frame>
  ),
  search: () => (
    <Frame size={14}>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </Frame>
  ),
  /** A component: a diamond, as in design tools. */
  component: () => (
    <Frame size={13}>
      <path d="M12 3.5 20.5 12 12 20.5 3.5 12z" />
    </Frame>
  ),
  file: () => (
    <Frame size={13}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </Frame>
  ),
  /** Clear the board (Lucide "eraser"). */
  eraser: () => (
    <Frame>
      <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />
      <path d="M22 21H7" />
      <path d="m5 11 9 9" />
    </Frame>
  ),
  /** Page and network: a globe (Lucide geometry). */
  globe: () => (
    <Frame size={13}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z" />
    </Frame>
  ),
  /** Tree disclosure triangle. */
  caret: () => (
    <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
      <path d="M2 1.2v5.6L6.6 4z" fill="currentColor" />
    </svg>
  ),
  close: () => (
    <Frame>
      <path d="M18 6 6 18M6 6l12 12" />
    </Frame>
  ),
  back: () => (
    <Frame>
      <path d="m15 18-6-6 6-6" />
    </Frame>
  ),
  chevronDown: () => (
    <Frame size={14}>
      <path d="m6 9 6 6 6-6" />
    </Frame>
  ),
  crosshair: () => (
    <Frame>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    </Frame>
  ),
  zap: () => (
    <Frame>
      <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
    </Frame>
  ),
  copy: () => (
    <Frame>
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </Frame>
  ),
  check: () => (
    <Frame>
      <path d="M20 6 9 17l-5-5" />
    </Frame>
  ),
  code: () => (
    <Frame>
      <path d="m16 18 6-6-6-6M8 6l-6 6 6 6" />
    </Frame>
  ),
  external: () => (
    <Frame size={13}>
      <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </Frame>
  ),
  eye: () => (
    <Frame>
      <path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" />
      <circle cx="12" cy="12" r="3" />
    </Frame>
  ),
  eyeOff: () => (
    <Frame>
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c4.64 0 8.6 2.94 9.94 6.65a1 1 0 0 1 0 .7 10.75 10.75 0 0 1-1.44 2.49M14.08 14.16a3 3 0 0 1-4.24-4.24M17.48 17.5a10.75 10.75 0 0 1-15.42-5.15 1 1 0 0 1 0-.7 10.75 10.75 0 0 1 4.45-5.14M2 2l20 20" />
    </Frame>
  ),
  more: () => (
    <Frame>
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <circle cx="19" cy="12" r="1" fill="currentColor" />
      <circle cx="5" cy="12" r="1" fill="currentColor" />
    </Frame>
  ),
  chevronRight: () => (
    <Frame size={14}>
      <path d="m9 18 6-6-6-6" />
    </Frame>
  ),
  check2: () => (
    <Frame size={14}>
      <path d="M20 6 9 17l-5-5" />
    </Frame>
  ),
}

type IconIssue = Pick<Issue, 'kind' | 'details'>

const KIND_ICONS: Record<IssueKind, (issue: IconIssue) => JSX.Element> = {
  // mouse-pointer-click
  'slow-interaction': () => (
    <Frame>
      <path d="M14 4.1 12 6M5.1 8l-2.9-.8M6 12l-1.9 2M7.2 2.2 8 5.1" />
      <path d="M9.04 9.69a.5.5 0 0 1 .65-.65l11 4.5a.5.5 0 0 1-.07.95l-4.35 1.04a1 1 0 0 0-.74.74l-1.04 4.35a.5.5 0 0 1-.95.07z" />
    </Frame>
  ),
  // cpu: the main thread was busy
  'long-frame': () => (
    <Frame>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <rect x="9" y="9" width="6" height="6" rx="1" />
      <path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2" />
    </Frame>
  ),
  // refresh: layout recalculated synchronously
  'forced-reflow': () => (
    <Frame>
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16M16 16h5v5" />
    </Frame>
  ),
  // a block that moved down
  'layout-shift': () => (
    <Frame>
      <rect x="3" y="3" width="18" height="7" rx="1.5" stroke-dasharray="2.4 2.6" />
      <rect x="3" y="14" width="18" height="7" rx="1.5" />
      <path d="M12 9v3.5M10 11l2 2 2-2" />
    </Frame>
  ),
  // gauge: loading speed
  'slow-lcp': () => (
    <Frame>
      <path d="m12 14 4-4" />
      <path d="M3.34 19a10 10 0 1 1 17.32 0" />
    </Frame>
  ),
  // hourglass: paint had to wait
  'render-blocking': () => (
    <Frame>
      <path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2" />
    </Frame>
  ),
  // image with expand corners
  'oversized-image': () => (
    <Frame>
      <path d="M3 9V5a2 2 0 0 1 2-2h4M15 3h4a2 2 0 0 1 2 2v4M21 15v4a2 2 0 0 1-2 2h-4M9 21H5a2 2 0 0 1-2-2v-4" />
      <circle cx="10" cy="10" r="1.5" />
      <path d="m17 15-2.3-2.3a1.5 1.5 0 0 0-2.1 0L8 17" />
    </Frame>
  ),
  // atom: component rendering
  'slow-render': () => (
    <Frame>
      <circle cx="12" cy="12" r="1" />
      <path d="M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.52-4.53-9.86-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.52 4.53 9.86 6.54 11.9 4.5Z" />
      <path d="M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.53 4.52-6.54 9.86-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5Z" />
    </Frame>
  ),
  'heavy-resource': (issue) => <ResourceIcon type={String(issue.details.type ?? '')} />,
}

/** Icon for an issue: by kind, and for downloads by what was downloaded. */
export function IssueIcon({ issue }: { issue: IconIssue }) {
  return KIND_ICONS[issue.kind](issue)
}
