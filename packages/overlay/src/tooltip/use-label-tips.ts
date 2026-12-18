import type { RefObject } from 'preact'
import { useEffect } from 'preact/hooks'
import type { TipApi } from './tip-types'

const LABEL_DELAY = 400

const tipTargetOf = (event: Event) => (event.target as Element | null)?.closest?.('[data-tip]') as HTMLElement | null

/** `data-tip` labels, by delegation: any element inside `root` can have one, with no wiring. */
export function useLabelTips(root: RefObject<HTMLElement | null>, api: TipApi) {
  useEffect(() => {
    const element = root.current
    if (!element) return

    const over = (event: Event) => {
      const target = tipTargetOf(event)
      if (!target?.dataset.tip) return
      api.open({ content: target.dataset.tip, anchor: target, kind: 'label', interactive: false }, LABEL_DELAY)
    }

    const out = (event: Event) => {
      const target = tipTargetOf(event)
      const movedTo = (event as PointerEvent).relatedTarget as Node | null
      if (target && !(movedTo && target.contains(movedTo))) api.close()
    }

    // Pressing the button is the answer to the hint: get out of the way.
    const press = (event: Event) => tipTargetOf(event) && api.close(true)

    const listeners: Array<[string, (event: Event) => void]> = [
      ['pointerover', over],
      ['pointerout', out],
      ['focusin', over],
      ['focusout', out],
      ['pointerdown', press],
    ]

    for (const [type, listener] of listeners) element.addEventListener(type, listener)

    return () => {
      for (const [type, listener] of listeners) element.removeEventListener(type, listener)
    }
  }, [root, api])
}
