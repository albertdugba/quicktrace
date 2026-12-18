/** @jsxImportSource preact */
import type { Corner } from './app/types'
import { dragResize, measurePanel } from './resize/drag-resize'
import { type Axis, freeEdges, type PanelSize, resized } from './resize/resize-math'

export type { PanelSize } from './resize/resize-math'

const KEY_STEP = 16

const KEY_DELTAS: Record<string, { x: number; y: number }> = {
  ArrowRight: { x: KEY_STEP, y: 0 },
  ArrowLeft: { x: -KEY_STEP, y: 0 },
  ArrowDown: { x: 0, y: KEY_STEP },
  ArrowUp: { x: 0, y: -KEY_STEP },
}

interface ResizersProps {
  corner: Corner
  size: PanelSize
  onSize: (size: PanelSize, isDone: boolean) => void
}

/**
 * Resize handles on the panel's free edges: the two facing the middle of the
 * screen, plus their shared corner. Drag to resize, arrow keys for 16px steps,
 * Home or double-click to go back to the default size.
 */
export function Resizers({ corner, size, onSize }: ResizersProps) {
  const { edgeX, edgeY, growth } = freeEdges(corner)
  const reset = () => onSize({}, true)

  const onPointerDown = (axis: Axis) => (event: PointerEvent) => {
    if (event.button !== 0) return
    event.preventDefault()
    dragResize(event, { axis, growth, size, onSize })
  }

  const onKeyDown = (axis: Axis) => (event: KeyboardEvent) => {
    if (event.key === 'Home') {
      event.preventDefault()
      reset()
      return
    }

    const delta = KEY_DELTAS[event.key]
    if (!delta) return

    event.preventDefault()
    const from = measurePanel(event.currentTarget as HTMLElement)

    onSize(resized(axis, from, delta, growth, size), true)
  }

  const handleProps = (axis: Axis) => ({
    onPointerDown: onPointerDown(axis),
    onKeyDown: onKeyDown(axis),
    onDblClick: reset,
    tabIndex: 0,
  })

  return (
    <>
      <div
        class={`qt-resize edge x ${edgeX}`}
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize width (double-click to reset)"
        {...handleProps('x')}
      />
      <div
        class={`qt-resize edge y ${edgeY}`}
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize height (double-click to reset)"
        {...handleProps('y')}
      />
      <div
        class={`qt-resize grip ${edgeY}-${edgeX}`}
        role="separator"
        aria-label="Resize (double-click to reset)"
        {...handleProps('xy')}
      />
    </>
  )
}
