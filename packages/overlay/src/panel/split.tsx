/** @jsxImportSource preact */
import { useLayoutEffect, useRef, useState } from 'preact/hooks'

export const SPLIT_AT = 680

export const LIST_KEY = 'quicktrace:split'

export function useWidth(ref: { current: HTMLElement | null }): number {
  const [width, setW] = useState(0)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    setW(element.clientWidth)

    const resizeObserver = new ResizeObserver(([entry]) => setW(entry!.contentRect.width))

    resizeObserver.observe(element)

    return () => resizeObserver.disconnect()
  }, [])
  return width
}

export function Divider({ onDrag }: { onDrag: (deltaX: number, isDone: boolean) => void }) {
  const start = useRef<number | null>(null)
  return (
    <div
      class="qt-divider"
      role="separator"
      aria-orientation="vertical"
      onPointerDown={(event) => {
        start.current = event.clientX
        try {
          ;(event.currentTarget as Element).setPointerCapture(event.pointerId)
        } catch {
          /* synthetic pointer */
        }
      }}
      onPointerMove={(event) => {
        if (start.current === null) return
        onDrag(event.clientX - start.current, false)
        start.current = event.clientX
      }}
      onPointerUp={(event) => {
        if (start.current === null) return
        onDrag(event.clientX - start.current, true)
        start.current = null
      }}
    />
  )
}
