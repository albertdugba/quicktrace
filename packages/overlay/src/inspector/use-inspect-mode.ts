import { HOST_TAG, type Issue, type Quicktrace, sourceOf } from '@quicktrace/core'
import { useEffect, useRef, useState } from 'preact/hooks'
import { openInEditor } from '../actions'
import type { HighlightLayer } from '../highlights'
import type { Hover } from './inspect-card'

interface InspectModeOptions {
  qt: Quicktrace
  layer: HighlightLayer
  onPick: (element: Element) => void
  onExit: () => void
}

type Listener = [type: string, handler: (event: never) => void, options: AddEventListenerOptions]

const severityRank = (issue: Issue) => (issue.severity === 'poor' ? 0 : 1)

/** Issues whose element is the hovered element or sits inside it, worst first. */
function issuesFor(qt: Quicktrace, element: Element): Issue[] {
  const isOnOrInside = (issue: Issue) =>
    qt.store.elementsFor(issue.id).some((candidate) => candidate === element || element.contains(candidate))

  return qt.store
    .list()
    .filter(isOnOrInside)
    .sort((left, right) => severityRank(left) - severityRank(right) || right.value - left.value)
}

/** The page element under a point; not Quicktrace's own UI, not the page root. */
function pick(x: number, y: number): Element | null {
  const top = document.elementFromPoint(x, y)
  if (!top || top.tagName.toLowerCase() === HOST_TAG) return null
  if (top === document.documentElement || top === document.body) return null

  return top
}

const isOurs = (event: Event) =>
  event.composedPath().some((node) => (node as Element).tagName?.toLowerCase() === HOST_TAG)

/** Forces a crosshair over the whole page; returns the undo. */
function crosshairCursor(): () => void {
  const style = document.createElement('style')

  style.textContent = '*, *::before, *::after { cursor: crosshair !important; }'
  document.head.appendChild(style)

  return () => style.remove()
}

const hoverOf = (qt: Quicktrace, element: Element | null): Hover | null =>
  element ? { element, rect: element.getBoundingClientRect(), issues: issuesFor(qt, element) } : null

/** Runs inspect mode while mounted: tracks the hovered element and turns page clicks into picks. */
export function useInspectMode({ qt, layer, onPick, onExit }: InspectModeOptions): Hover | null {
  const [hover, setHover] = useState<Hover | null>(null)
  const hoverRef = useRef<Hover | null>(null)

  hoverRef.current = hover

  useEffect(() => {
    let frameRequest = 0
    let lastElement: Element | null = null

    const onMove = (event: PointerEvent) => {
      cancelAnimationFrame(frameRequest)
      frameRequest = requestAnimationFrame(() => {
        const element = pick(event.clientX, event.clientY)
        if (element === lastElement) return

        lastElement = element
        layer.setHovered(element)
        setHover(hoverOf(qt, element))
      })
    }

    const onScroll = () => {
      const hovered = hoverRef.current
      if (hovered) setHover({ ...hovered, rect: hovered.element.getBoundingClientRect() })
    }

    // Swallow the page's own reactions to presses while inspecting.
    const block = (event: Event) => {
      if (isOurs(event)) return
      event.preventDefault()
      event.stopPropagation()
    }

    const onClick = (event: MouseEvent) => {
      if (isOurs(event)) return

      block(event)

      const element = pick(event.clientX, event.clientY)
      if (!element) return

      const source = sourceOf(element)

      if ((event.metaKey || event.ctrlKey) && source) void openInEditor(source)
      else onPick(element)
      onExit()
    }

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onExit()
    }

    const capture = { capture: true }
    const listeners: Listener[] = [
      ['pointermove', onMove, capture],
      ['scroll', onScroll, { capture: true, passive: true }],
      ['pointerdown', block, capture],
      ['mousedown', block, capture],
      ['pointerup', block, capture],
      ['mouseup', block, capture],
      ['click', onClick, capture],
      ['keydown', onKey, capture],
    ]

    const removeCursor = crosshairCursor()

    layer.setInspecting(true)
    for (const [type, handler, options] of listeners) addEventListener(type, handler as EventListener, options)

    return () => {
      cancelAnimationFrame(frameRequest)
      removeCursor()
      layer.setHovered(null)
      layer.setInspecting(false)
      for (const [type, handler, options] of listeners) removeEventListener(type, handler as EventListener, options)
    }
  }, [qt, layer, onPick, onExit])

  return hover
}
