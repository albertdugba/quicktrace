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
    const onKey = (event: KeyboardEvent) => {
      if (!event.altKey || !event.shiftKey) {
        if (event.key === 'Escape' && isOpen && !isInspecting) hide()
        return
      }
      if (event.code === 'KeyQ') (isOpen ? hide : show)()
      if (event.code === 'KeyC') toggleInspect()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [isOpen, isInspecting, show, hide, toggleInspect])
}
