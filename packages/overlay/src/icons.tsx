/** @jsxImportSource preact */
import type { Issue } from '@quicktrace/core'
import type { ComponentChildren } from 'preact'

/*
 * One icon language: 24px grid, 1.6 stroke, round caps, rendered at 16px.
 * Geometry follows Lucide (ISC licence, https://lucide.dev) so the set stays
 * consistent; a few marks (layout shift, oversized image) are drawn to match.
 */
function I({ children, size = 16, stroke = 1.6 }: { children: ComponentChildren; size?: number; stroke?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={stroke}
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const Icon = {
  /** React DevTools' "select an element" mark: a cursor over a frame. */
  select: () => (
    <I>
      <path d="M12.03 12.68a.5.5 0 0 1 .65-.65l9 3.5a.5.5 0 0 1-.03.94l-3.45 1.07a1 1 0 0 0-.66.66l-1.07 3.44a.5.5 0 0 1-.94.03z" />
      <path d="M21 11V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6" />
    </I>
  ),
  search: () => (
    <I size={14}>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </I>
  ),
  /** A component: a diamond, as in design tools. */
  component: () => (
    <I size={13}>
      <path d="M12 3.5 20.5 12 12 20.5 3.5 12z" />
    </I>
  ),
  file: () => (
    <I size={13}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </I>
  ),
  /** Clear the board (Lucide "eraser"). */
  eraser: () => (
    <I>
      <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />
      <path d="M22 21H7" />
      <path d="m5 11 9 9" />
    </I>
  ),
  /** Page and network: a globe (Lucide geometry). */
  globe: () => (
    <I size={13}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z" />
    </I>
  ),
  /** Tree disclosure triangle. */
  caret: () => (
    <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
      <path d="M2 1.2v5.6L6.6 4z" fill="currentColor" />
    </svg>
  ),
  close: () => (
    <I>
      <path d="M18 6 6 18M6 6l12 12" />
    </I>
  ),
  back: () => (
    <I>
      <path d="m15 18-6-6 6-6" />
    </I>
  ),
  chevronDown: () => (
    <I size={14}>
      <path d="m6 9 6 6 6-6" />
    </I>
  ),
  crosshair: () => (
    <I>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    </I>
  ),
  zap: () => (
    <I>
      <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
    </I>
  ),
  copy: () => (
    <I>
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </I>
  ),
  check: () => (
    <I>
      <path d="M20 6 9 17l-5-5" />
    </I>
  ),
  code: () => (
    <I>
      <path d="m16 18 6-6-6-6M8 6l-6 6 6 6" />
    </I>
  ),
  external: () => (
    <I size={13}>
      <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </I>
  ),
  eye: () => (
    <I>
      <path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" />
      <circle cx="12" cy="12" r="3" />
    </I>
  ),
  eyeOff: () => (
    <I>
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c4.64 0 8.6 2.94 9.94 6.65a1 1 0 0 1 0 .7 10.75 10.75 0 0 1-1.44 2.49M14.08 14.16a3 3 0 0 1-4.24-4.24M17.48 17.5a10.75 10.75 0 0 1-15.42-5.15 1 1 0 0 1 0-.7 10.75 10.75 0 0 1 4.45-5.14M2 2l20 20" />
    </I>
  ),
  more: () => (
    <I>
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <circle cx="19" cy="12" r="1" fill="currentColor" />
      <circle cx="5" cy="12" r="1" fill="currentColor" />
    </I>
  ),
  chevronRight: () => (
    <I size={14}>
      <path d="m9 18 6-6-6-6" />
    </I>
  ),
  check2: () => (
    <I size={14}>
      <path d="M20 6 9 17l-5-5" />
    </I>
  ),
}

/** Icon for an issue: by kind, and for downloads by what was downloaded. */
export function IssueIcon({ issue }: { issue: Pick<Issue, 'kind' | 'details'> }) {
  switch (issue.kind) {
    case 'slow-interaction': // mouse-pointer-click
      return (
        <I>
          <path d="M14 4.1 12 6M5.1 8l-2.9-.8M6 12l-1.9 2M7.2 2.2 8 5.1" />
          <path d="M9.04 9.69a.5.5 0 0 1 .65-.65l11 4.5a.5.5 0 0 1-.07.95l-4.35 1.04a1 1 0 0 0-.74.74l-1.04 4.35a.5.5 0 0 1-.95.07z" />
        </I>
      )
    case 'long-frame': // cpu: the main thread was busy
      return (
        <I>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <rect x="9" y="9" width="6" height="6" rx="1" />
          <path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2" />
        </I>
      )
    case 'forced-reflow': // refresh: layout recalculated synchronously
      return (
        <I>
          <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16M16 16h5v5" />
        </I>
      )
    case 'layout-shift': // a block that moved down
      return (
        <I>
          <rect x="3" y="3" width="18" height="7" rx="1.5" stroke-dasharray="2.4 2.6" />
          <rect x="3" y="14" width="18" height="7" rx="1.5" />
          <path d="M12 9v3.5M10 11l2 2 2-2" />
        </I>
      )
    case 'slow-lcp': // gauge: loading speed
      return (
        <I>
          <path d="m12 14 4-4" />
          <path d="M3.34 19a10 10 0 1 1 17.32 0" />
        </I>
      )
    case 'render-blocking': // hourglass: paint had to wait
      return (
        <I>
          <path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2" />
        </I>
      )
    case 'oversized-image': // image with expand corners
      return (
        <I>
          <path d="M3 9V5a2 2 0 0 1 2-2h4M15 3h4a2 2 0 0 1 2 2v4M21 15v4a2 2 0 0 1-2 2h-4M9 21H5a2 2 0 0 1-2-2v-4" />
          <circle cx="10" cy="10" r="1.5" />
          <path d="m17 15-2.3-2.3a1.5 1.5 0 0 0-2.1 0L8 17" />
        </I>
      )
    case 'slow-render': // atom: component rendering
      return (
        <I>
          <circle cx="12" cy="12" r="1" />
          <path d="M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.52-4.53-9.86-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.52 4.53 9.86 6.54 11.9 4.5Z" />
          <path d="M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.53 4.52-6.54 9.86-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5Z" />
        </I>
      )
    case 'heavy-resource':
      return <ResourceIcon type={String(issue.details.type ?? '')} />
  }
}

function ResourceIcon({ type }: { type: string }) {
  switch (type) {
    case 'image':
      return (
        <I>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21" />
        </I>
      )
    case 'script':
      return (
        <I>
          <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" />
          <path d="M14 2v4a2 2 0 0 0 2 2h4M10 12.5 8 15l2 2.5M14 12.5l2 2.5-2 2.5" />
        </I>
      )
    case 'font':
      return (
        <I>
          <path d="M4 7V4h16v3M9 20h6M12 4v16" />
        </I>
      )
    case 'stylesheet':
      return (
        <I>
          <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" />
          <path d="M14 2v4a2 2 0 0 0 2 2h4M8 13h2M8 17h2M14 13h2M14 17h2" />
        </I>
      )
    case 'media':
      return (
        <I>
          <path d="m16 13 5.22 3.48a.5.5 0 0 0 .78-.42V7.87a.5.5 0 0 0-.75-.43L16 10.5" />
          <rect x="2" y="6" width="14" height="12" rx="2" />
        </I>
      )
    default: // weight
      return (
        <I>
          <circle cx="12" cy="5" r="3" />
          <path d="M6.5 8a2 2 0 0 0-1.9 1.46L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.92-2.54L19.4 9.5A2 2 0 0 0 17.48 8Z" />
        </I>
      )
  }
}
