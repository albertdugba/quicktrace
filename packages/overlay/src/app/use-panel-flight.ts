import { useCallback, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { FLY_BACK_MS, fly } from './fly'

// If the return flight's promise never settles, close anyway after this many flight lengths.
const CLOSE_FALLBACK_FLIGHTS = 12

/**
 * Opens and closes the panel with the Tracer flying between the dock and the panel's edge.
 * `closing` stays true while it flies back, so the panel can animate out.
 */
export function usePanelFlight(onOpen: () => void) {
  const [isOpen, setOpen] = useState(false)
  const [isClosing, setClosing] = useState(false)
  const dock = useRef<HTMLButtonElement>(null)
  const perch = useRef<HTMLButtonElement>(null)
  const flightFrom = useRef<DOMRect | null>(null)

  const show = useCallback(() => {
    onOpen()
    flightFrom.current = dock.current?.getBoundingClientRect() ?? null
    setClosing(false)
    setOpen(true)
  }, [onOpen])

  const hide = useCallback(() => {
    const el = perch.current
    const to = dock.current?.getBoundingClientRect()
    const flight = el && to ? fly(el, to, el.getBoundingClientRect(), true) : null
    setClosing(true)

    // Swap back to the docked Tracer only once the flight has landed on it.
    let isDone = false
    const finish = () => {
      if (isDone) return
      isDone = true
      setOpen(false)
      setClosing(false)
    }
    flight?.finished.then(finish, finish)
    setTimeout(finish, flight ? FLY_BACK_MS * CLOSE_FALLBACK_FLIGHTS : 0)
  }, [])

  const toggle = () => (isOpen && !isClosing ? hide() : show())

  useLayoutEffect(() => {
    const el = perch.current
    const from = flightFrom.current
    if (!isOpen || !el || !from) return
    flightFrom.current = null
    fly(el, from, el.getBoundingClientRect(), false)
  }, [isOpen])

  return { isOpen, isClosing, show, hide, toggle, dock, perch }
}
