import { useRef, useState } from 'preact/hooks'
import type { Point } from './types'

// Below this, a press is a click, not a drag.
const DRAG_THRESHOLD_PX = 5

interface Press extends Point {
  offset: Point
  hasMoved: boolean
}

interface UseDockDragOptions {
  onTap: () => void
  onDrop: (at: Point) => void
}

/** Drag to move the dock; a press that barely moves is a tap. */
export function useDockDrag({ onTap, onDrop }: UseDockDragOptions) {
  const [drag, setDrag] = useState<Point | null>(null)
  const press = useRef<Press | null>(null)
  const dragRef = useRef(drag)

  dragRef.current = drag

  const onPointerDown = (event: PointerEvent) => {
    const target = event.currentTarget as HTMLElement
    const rect = target.getBoundingClientRect()
    const offset = { x: event.clientX - rect.left, y: event.clientY - rect.top }

    press.current = { x: event.clientX, y: event.clientY, offset, hasMoved: false }
    target.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent) => {
    const current = press.current
    if (!current) return
    if (!current.hasMoved && Math.hypot(event.clientX - current.x, event.clientY - current.y) < DRAG_THRESHOLD_PX)
      return

    current.hasMoved = true
    setDrag({ x: event.clientX - current.offset.x, y: event.clientY - current.offset.y })
  }

  const onPointerUp = () => {
    const released = press.current

    press.current = null
    if (!released) return

    const droppedAt = dragRef.current
    if (!released.hasMoved || !droppedAt) return onTap()

    onDrop(droppedAt)
    setDrag(null)
  }

  return { drag, handlers: { onPointerDown, onPointerMove, onPointerUp } }
}
