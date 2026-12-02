import { useRef, useState } from 'preact/hooks'
import type { Point } from './types'

// Below this, a press is a click, not a drag.
const DRAG_THRESHOLD_PX = 5

interface Press extends Point {
  offset: Point
  hasMoved: boolean
}

/** Drag to move the dock; a press that barely moves is a tap. */
export function useDockDrag({ onTap, onDrop }: { onTap: () => void; onDrop: (at: Point) => void }) {
  const [drag, setDrag] = useState<Point | null>(null)
  const press = useRef<Press | null>(null)
  const dragRef = useRef(drag)
  dragRef.current = drag

  const onPointerDown = (e: PointerEvent) => {
    const target = e.currentTarget as HTMLElement
    const rect = target.getBoundingClientRect()
    const offset = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    press.current = { x: e.clientX, y: e.clientY, offset, hasMoved: false }
    target.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: PointerEvent) => {
    const current = press.current
    if (!current) return
    if (!current.hasMoved && Math.hypot(e.clientX - current.x, e.clientY - current.y) < DRAG_THRESHOLD_PX) return
    current.hasMoved = true
    setDrag({ x: e.clientX - current.offset.x, y: e.clientY - current.offset.y })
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
