/** @jsxImportSource preact */
import type { ComponentChildren } from 'preact'

interface IconFrameProps {
  children: ComponentChildren
  size?: number
  stroke?: number
}

export function IconFrame({ children, size = 16, stroke = 1.6 }: IconFrameProps) {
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
