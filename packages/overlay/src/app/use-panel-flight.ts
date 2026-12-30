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
  const flightBack = useRef<Animation | null>(null)

  const show = useCallback(() => {
    onOpen()
    flightFrom.current = dock.current?.getBoundingClientRect() ?? null
    setClosing(false)
    setOpen(true)
  }, [onOpen])

  const hide = useCallback(() => {
    const element = perch.current
    const to = dock.current?.getBoundingClientRect()
    const flight =
      element && to ? fly({ element, from: to, to: element.getBoundingClientRect(), isReturning: true }) : null

    flightBack.current = flight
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

  useLayoutEffect(() => {
    const element = perch.current
    const from = flightFrom.current
    if (!isOpen || !element || !from) return

    flightFrom.current = null
    flightBack.current?.cancel()
    fly({ element, from, to: element.getBoundingClientRect(), isReturning: false })
  }, [isOpen])

  return { isOpen, isClosing, show, hide, dock, perch }
}
