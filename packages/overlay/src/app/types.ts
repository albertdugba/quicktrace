import type { Theme } from '../theme'

export type Corner = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right'

export type HighlightMode = 'inspect' | 'live'

export interface AppOptions {
  position?: Corner
  highlights?: HighlightMode
  /** Follows the OS by default. */
  theme?: Theme
  /**
   * Show the open panel in a cross-site frame, which the browser runs on its
   * own main thread, so the panel stays responsive while the page is busy.
   * On by default where the dev server can serve it; false keeps it in the page.
   */
  isolatePanel?: boolean
}

export interface Sides {
  vertical: 'top' | 'bottom'
  horizontal: 'left' | 'right'
}

export interface Point {
  x: number
  y: number
}
