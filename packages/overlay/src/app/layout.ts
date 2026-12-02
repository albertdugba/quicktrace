import type { PanelSize } from '../resize'
import type { Corner, Point, Sides } from './types'

export const DOCK_SIZE = 64
export const PERCH_SIZE = 84
const GAP = 16

export function sidesOf(corner: Corner): Sides {
  const [v, h] = corner.split('-') as [Sides['v'], Sides['h']]
  return { v, h }
}

/** The corner a dock dropped at `point` snaps to, judged by the dock's centre. */
export function nearestCorner(point: Point, viewport = { width: innerWidth, height: innerHeight }): Corner {
  const v = point.y + DOCK_SIZE / 2 < viewport.height / 2 ? 'top' : 'bottom'
  const h = point.x + DOCK_SIZE / 2 < viewport.width / 2 ? 'left' : 'right'
  return `${v}-${h}`
}

export function dockStyle({ v, h }: Sides, drag: Point | null): Record<string, string> {
  if (drag) return { left: `${drag.x}px`, top: `${drag.y}px` }
  return { [v]: `${GAP}px`, [h]: `${GAP}px` }
}

/** Places the panel in its corner; at the top it clears the dock, which stays visible above it. */
export function panelStyle({ v, h }: Sides, size: PanelSize): Record<string, string> {
  return {
    [v]: `${v === 'top' ? GAP + DOCK_SIZE : GAP}px`,
    [h]: `${GAP}px`,
    '--origin': `${h} ${v}`,
    '--dy': v === 'bottom' ? '6px' : '-6px',
    ...(size.w ? { '--qt-w': `${size.w}px` } : {}),
    // A height the user chose replaces the default cap, but never the viewport.
    ...(size.h ? { '--qt-h': `${size.h}px`, '--qt-hmax': 'calc(100vh - 96px)' } : {}),
  }
}
