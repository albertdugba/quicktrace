import type { PanelSize } from '../resize'
import type { Corner, Point, Sides } from './types'

export const DOCK_SIZE = 64
export const PERCH_SIZE = 84
const GAP = 16

export function sidesOf(corner: Corner): Sides {
  const [vertical, horizontal] = corner.split('-') as [Sides['vertical'], Sides['horizontal']]
  return { vertical, horizontal }
}

/** The corner a dock dropped at `point` snaps to, judged by the dock's centre. */
export function nearestCorner(point: Point, viewport = { width: innerWidth, height: innerHeight }): Corner {
  const vertical = point.y + DOCK_SIZE / 2 < viewport.height / 2 ? 'top' : 'bottom'
  const horizontal = point.x + DOCK_SIZE / 2 < viewport.width / 2 ? 'left' : 'right'
  return `${vertical}-${horizontal}`
}

export function dockStyle({ vertical, horizontal }: Sides, drag: Point | null): Record<string, string> {
  if (drag) return { left: `${drag.x}px`, top: `${drag.y}px` }
  return { [vertical]: `${GAP}px`, [horizontal]: `${GAP}px` }
}

/** Places the panel in its corner; at the top it clears the dock, which stays visible above it. */
export function panelStyle({ vertical, horizontal }: Sides, size: PanelSize): Record<string, string> {
  return {
    [vertical]: `${vertical === 'top' ? GAP + DOCK_SIZE : GAP}px`,
    [horizontal]: `${GAP}px`,
    '--origin': `${horizontal} ${vertical}`,
    '--dy': vertical === 'bottom' ? '6px' : '-6px',
    ...(size.width ? { '--qt-w': `${size.width}px` } : {}),
    // A height the user chose replaces the default cap, but never the viewport.
    ...(size.height ? { '--qt-h': `${size.height}px`, '--qt-hmax': 'calc(100vh - 96px)' } : {}),
  }
}
