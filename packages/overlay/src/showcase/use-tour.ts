import { useEffect, useRef } from 'preact/hooks'

/** Anything a visitor does to take the panel over. Hovering only pauses the tour; these end it. */
const TAKEOVER_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const

interface TourOptions {
  /** The element the panel lives in: events from inside its shadow root reach it. */
  host: HTMLElement
  /** Issue ids to open, in order; the tour loops. Empty means no tour. */
  stops: string[]
  intervalMs: number
  open: (id: string) => void
}

/** The stop after `current`, wrapping round; the first stop when `current` isn't one. */
export function nextStop(stops: string[], current: string | null): string | undefined {
  const index = current === null ? -1 : stops.indexOf(current)

  return stops[(index + 1) % stops.length]
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Opens one issue after another while the panel is on screen and not hovered, and stops for good the moment the
 * visitor clicks, scrolls, types or touches inside it. With reduced motion it never starts.
 */
export function useTour({ host, stops, intervalMs, open }: TourOptions): void {
  const latestOpen = useRef(open)

  latestOpen.current = open

  useEffect(() => {
    if (stops.length === 0 || prefersReducedMotion()) return

    let current: string | null = stops[0] ?? null
    let isHovered = false
    let isOnScreen = false

    const advance = () => {
      if (isHovered || !isOnScreen) return

      current = nextStop(stops, current) ?? null
      if (current) latestOpen.current(current)
    }

    const timer = setInterval(advance, intervalMs)
    const visibility = new IntersectionObserver(([entry]) => {
      isOnScreen = entry?.isIntersecting ?? false
    })
    const onEnter = () => {
      isHovered = true
    }
    const onLeave = () => {
      isHovered = false
    }
    const stop = () => {
      clearInterval(timer)
      visibility.disconnect()
      host.removeEventListener('pointerenter', onEnter)
      host.removeEventListener('pointerleave', onLeave)
      for (const type of TAKEOVER_EVENTS) host.removeEventListener(type, stop, true)
    }

    visibility.observe(host)
    host.addEventListener('pointerenter', onEnter)
    host.addEventListener('pointerleave', onLeave)
    for (const type of TAKEOVER_EVENTS) host.addEventListener(type, stop, { capture: true, passive: true })

    return stop
  }, [host, stops, intervalMs])
}
