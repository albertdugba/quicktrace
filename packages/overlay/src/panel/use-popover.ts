import { useEffect, useRef, useState } from 'preact/hooks'

/** Closes when clicking anywhere else, inside the overlay or on the page. */
export function usePopover() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const onDown = (event: Event) => {
      if (ref.current && !event.composedPath().includes(ref.current)) setOpen(false)
    }
    const root = ref.current?.getRootNode() as ShadowRoot | undefined

    root?.addEventListener('pointerdown', onDown)
    document.addEventListener('pointerdown', onDown)

    return () => {
      root?.removeEventListener('pointerdown', onDown)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  return { open, setOpen, ref }
}
