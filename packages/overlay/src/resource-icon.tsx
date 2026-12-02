/** @jsxImportSource preact */
import { IconFrame } from './icon-frame'

/** Displays the downloaded resource type in a performance issue. */
export function ResourceIcon({ type }: { type: string }) {
  switch (type) {
    case 'image':
      return (
        <IconFrame>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21" />
        </IconFrame>
      )
    case 'script':
      return (
        <IconFrame>
          <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" />
          <path d="M14 2v4a2 2 0 0 0 2 2h4M10 12.5 8 15l2 2.5M14 12.5l2 2.5-2 2.5" />
        </IconFrame>
      )
    case 'font':
      return (
        <IconFrame>
          <path d="M4 7V4h16v3M9 20h6M12 4v16" />
        </IconFrame>
      )
    case 'stylesheet':
      return (
        <IconFrame>
          <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" />
          <path d="M14 2v4a2 2 0 0 0 2 2h4M8 13h2M8 17h2M14 13h2M14 17h2" />
        </IconFrame>
      )
    case 'media':
      return (
        <IconFrame>
          <path d="m16 13 5.22 3.48a.5.5 0 0 0 .78-.42V7.87a.5.5 0 0 0-.75-.43L16 10.5" />
          <rect x="2" y="6" width="14" height="12" rx="2" />
        </IconFrame>
      )
    default:
      return (
        <IconFrame>
          <circle cx="12" cy="5" r="3" />
          <path d="M6.5 8a2 2 0 0 0-1.9 1.46L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.92-2.54L19.4 9.5A2 2 0 0 0 17.48 8Z" />
        </IconFrame>
      )
  }
}
