import type { Corner } from '../app/types'

export interface PanelSize {
  width?: number
  height?: number
}

/** Which dimensions a handle changes: the side edge, the top or bottom edge, or the corner grip. */
export type Axis = 'x' | 'y' | 'xy'

/** +1 when moving the pointer right or down grows the panel, -1 when it shrinks it. */
export interface Growth {
  x: 1 | -1
  y: 1 | -1
}

interface Measured {
  width: number
  height: number
}

interface Delta {
  x: number
  y: number
}

const MIN_WIDTH = 320
const MIN_HEIGHT = 240
const VIEWPORT_MARGIN_X = 32
// Leave room for the mascot riding the top edge and the 16px inset.
const VIEWPORT_MARGIN_Y = 96

const clampWidth = (width: number) => Math.round(Math.max(MIN_WIDTH, Math.min(width, innerWidth - VIEWPORT_MARGIN_X)))
const clampHeight = (height: number) =>
  Math.round(Math.max(MIN_HEIGHT, Math.min(height, innerHeight - VIEWPORT_MARGIN_Y)))

/** The free edges (the two facing the middle of the screen) and which way growing moves them. */
export function freeEdges(corner: Corner) {
  const [vertical, horizontal] = corner.split('-') as ['top' | 'bottom', 'left' | 'right']

  // Growing moves the free edge away from the docked corner.
  const growth: Growth = { x: horizontal === 'left' ? 1 : -1, y: vertical === 'bottom' ? -1 : 1 }

  return {
    edgeX: horizontal === 'left' ? 'right' : 'left',
    edgeY: vertical === 'bottom' ? 'top' : 'bottom',
    growth,
  }
}

/** The new size after moving a handle by `delta` pixels; dimensions the handle doesn't own keep `size`. */
export function resized(axis: Axis, from: Measured, delta: Delta, growth: Growth, size: PanelSize): PanelSize {
  const changesWidth = axis !== 'y' && delta.x !== 0
  const changesHeight = axis !== 'x' && delta.y !== 0

  return {
    width: changesWidth ? clampWidth(from.width + delta.x * growth.x) : size.width,
    height: changesHeight ? clampHeight(from.height + delta.y * growth.y) : size.height,
  }
}
