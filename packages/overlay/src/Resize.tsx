/** @jsxImportSource preact */
import type { Corner } from './app/types'

export interface PanelSize {
  w?: number
  h?: number
}

export const DEFAULT_WIDTH = 380
const MIN_W = 320
const MIN_H = 240
const STEP = 16

const clampW = (w: number) => Math.round(Math.max(MIN_W, Math.min(w, innerWidth - 32)))
// Leave room for the mascot riding the top edge and the 16px inset.
const clampH = (h: number) => Math.round(Math.max(MIN_H, Math.min(h, innerHeight - 96)))

type Axis = 'x' | 'y' | 'xy'

/**
 * Resize handles on the panel's free edges: the two facing the middle of the
 * screen, plus their shared corner. Drag to resize, arrow keys for 16px steps,
 * double-click to go back to the default size.
 */
export function Resizers({
  corner,
  size,
  onSize,
}: {
  corner: Corner
  size: PanelSize
  onSize: (size: PanelSize, done: boolean) => void
}) {
  const [v, h] = corner.split('-') as ['top' | 'bottom', 'left' | 'right']
  const edgeX = h === 'left' ? 'right' : 'left'
  const edgeY = v === 'bottom' ? 'top' : 'bottom'
  // Growing moves the free edge away from the docked corner.
  const signX = h === 'left' ? 1 : -1
  const signY = v === 'bottom' ? -1 : 1

  const measure = (handle: HTMLElement) => {
    const panel = handle.parentElement!.querySelector('.qt-panel')!.getBoundingClientRect()
    return { w: panel.width, h: panel.height }
  }

  const start = (axis: Axis) => (e: PointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    const handle = e.currentTarget as HTMLElement
    const wrap = handle.parentElement!
    const from = { x: e.clientX, y: e.clientY, ...measure(handle) }
    let next: PanelSize = { ...size }
    try {
      handle.setPointerCapture(e.pointerId) // keep receiving moves outside the handle
    } catch {
      // Pointer already gone (or synthetic): moves still arrive while over the handle.
    }
    wrap.classList.add('resizing')
    const selection = document.documentElement.style.userSelect
    document.documentElement.style.userSelect = 'none'

    const move = (ev: PointerEvent) => {
      next = {
        w: axis !== 'y' ? clampW(from.w + (ev.clientX - from.x) * signX) : size.w,
        h: axis !== 'x' ? clampH(from.h + (ev.clientY - from.y) * signY) : size.h,
      }
      onSize(next, false)
    }
    const up = () => {
      handle.removeEventListener('pointermove', move)
      handle.removeEventListener('pointerup', up)
      handle.removeEventListener('pointercancel', up)
      wrap.classList.remove('resizing')
      document.documentElement.style.userSelect = selection
      onSize(next, true)
    }
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', up)
    handle.addEventListener('pointercancel', up)
  }

  const keys = (axis: Axis) => (e: KeyboardEvent) => {
    const handle = e.currentTarget as HTMLElement
    const now = measure(handle)
    const dx = e.key === 'ArrowRight' ? STEP : e.key === 'ArrowLeft' ? -STEP : 0
    const dy = e.key === 'ArrowDown' ? STEP : e.key === 'ArrowUp' ? -STEP : 0
    if (e.key === 'Home') {
      e.preventDefault()
      onSize({}, true)
      return
    }
    if (!dx && !dy) return
    e.preventDefault()
    onSize(
      {
        w: axis !== 'y' && dx ? clampW(now.w + dx * signX) : size.w,
        h: axis !== 'x' && dy ? clampH(now.h + dy * signY) : size.h,
      },
      true,
    )
  }

  const reset = () => onSize({}, true)
  const common = (axis: Axis) => ({ onPointerDown: start(axis), onKeyDown: keys(axis), onDblClick: reset, tabIndex: 0 })

  return (
    <>
      <div
        class={`qt-resize edge x ${edgeX}`}
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize width (double-click to reset)"
        {...common('x')}
      />
      <div
        class={`qt-resize edge y ${edgeY}`}
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize height (double-click to reset)"
        {...common('y')}
      />
      <div
        class={`qt-resize grip ${edgeY}-${edgeX}`}
        role="separator"
        aria-label="Resize (double-click to reset)"
        {...common('xy')}
      />
    </>
  )
}
