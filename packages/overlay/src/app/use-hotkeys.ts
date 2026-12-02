import { useEffect } from 'preact/hooks'

interface Hotkeys {
  isOpen: boolean
  isInspecting: boolean
  show: () => void
  hide: () => void
  toggleInspect: () => void
}

/** ⌥⇧Q toggles the panel, ⌥⇧C toggles inspect mode, Esc closes the panel. */
export function useHotkeys({ isOpen, isInspecting, show, hide, toggleInspect }: Hotkeys) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || !e.shiftKey) {
        if (e.key === 'Escape' && isOpen && !isInspecting) hide()
        return
      }
      if (e.code === 'KeyQ') (isOpen ? hide : show)()
      if (e.code === 'KeyC') toggleInspect()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [isOpen, isInspecting, show, hide, toggleInspect])
}
