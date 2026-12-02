import type { Theme } from '../theme'

export type Corner = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right'

export type HighlightMode = 'inspect' | 'live'

export interface AppOptions {
  position?: Corner
  highlights?: HighlightMode
  /** Follows the OS by default. */
  theme?: Theme
}

export interface Sides {
  v: 'top' | 'bottom'
  h: 'left' | 'right'
}

export interface Point {
  x: number
  y: number
}
