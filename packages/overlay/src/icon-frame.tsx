/** @jsxImportSource preact */
import type { ComponentChildren } from 'preact'

/** Renders an icon on Quicktrace's shared 24px, round-stroke grid. */
export function IconFrame({
  children,
  size = 16,
  stroke = 1.6,
}: {
  children: ComponentChildren
  size?: number
  stroke?: number
}) {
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
