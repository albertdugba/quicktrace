import { useCallback, useState } from 'preact/hooks'

/** What the panel is looking at: one issue, or one page element. Choosing one clears the other. */
export interface Selection {
  selectedId: string | null
  focusedElement: Element | null
  selectIssue: (id: string | null) => void
  focusElement: (element: Element) => void
  clearFocus: () => void
}

export function useSelection(): Selection {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusedElement, setFocusedElement] = useState<Element | null>(null)

  const focusElement = useCallback((element: Element) => {
    setSelectedId(null)
    setFocusedElement(element)
  }, [])

  const clearFocus = useCallback(() => setFocusedElement(null), [])

  return { selectedId, focusedElement, selectIssue: setSelectedId, focusElement, clearFocus }
}
