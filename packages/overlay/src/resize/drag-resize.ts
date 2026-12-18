import { type Axis, type Growth, type PanelSize, resized } from './resize-math'

export interface DragResizeOptions {
  axis: Axis
  growth: Growth
  size: PanelSize
  onSize: (size: PanelSize, isDone: boolean) => void
}

/** The panel's current size, read from the handle's sibling panel. */
export function measurePanel(handle: HTMLElement) {
  const panel = handle.parentElement!.querySelector('.qt-panel')!.getBoundingClientRect()
  return { width: panel.width, height: panel.height }
}

function capturePointer(handle: HTMLElement, pointerId: number) {
  try {
    handle.setPointerCapture(pointerId) // keep receiving moves outside the handle
  } catch {
    // Pointer already gone (or synthetic): moves still arrive while over the handle.
  }
}

/** Stops page text being selected while dragging; returns the undo. */
function blockTextSelection(): () => void {
  const root = document.documentElement.style
  const previous = root.userSelect

  root.userSelect = 'none'

  return () => {
    root.userSelect = previous
  }
}

/** Follows the pointer from a handle until release, reporting sizes as it goes and once more when done. */
export function dragResize(event: PointerEvent, { axis, growth, size, onSize }: DragResizeOptions) {
  const handle = event.currentTarget as HTMLElement
  const wrap = handle.parentElement!
  const from = measurePanel(handle)
  const origin = { x: event.clientX, y: event.clientY }
  let next: PanelSize = { ...size }

  capturePointer(handle, event.pointerId)
  wrap.classList.add('resizing')
  const restoreSelection = blockTextSelection()

  const move = (moveEvent: PointerEvent) => {
    const delta = { x: moveEvent.clientX - origin.x, y: moveEvent.clientY - origin.y }
    next = resized(axis, from, delta, growth, size)
    onSize(next, false)
  }

  const release = () => {
    handle.removeEventListener('pointermove', move)
    handle.removeEventListener('pointerup', release)
    handle.removeEventListener('pointercancel', release)
    wrap.classList.remove('resizing')
    restoreSelection()
    onSize(next, true)
  }

  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', release)
  handle.addEventListener('pointercancel', release)
}
