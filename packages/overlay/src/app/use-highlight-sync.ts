import type { Issue } from '@quicktrace/core'
import { useEffect } from 'preact/hooks'
import type { HighlightLayer } from '../highlights'

interface HighlightSyncOptions {
  layer: HighlightLayer
  isShowing: boolean
  isInspecting: boolean
  selected: Issue | null
  focusedElement: Element | null
}

/** Keeps the page highlights on what the open panel shows; the inspector draws its own. */
export function useHighlightSync({ layer, isShowing, isInspecting, selected, focusedElement }: HighlightSyncOptions) {
  useEffect(() => {
    if (!isInspecting) layer.focus(isShowing ? selected : null)
  }, [layer, isShowing, selected, isInspecting])

  useEffect(
    () => layer.pin(isShowing && focusedElement && !selected ? focusedElement : null),
    [layer, isShowing, focusedElement, selected],
  )
}
