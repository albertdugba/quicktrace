import type { ComponentChildren } from 'preact'

export interface Tip {
  content: ComponentChildren
  anchor: Element
  /** 'label' for short button hints, 'card' for rich hover cards. */
  kind: 'label' | 'card'
  /** Interactive cards stay open while the pointer moves into them (so links inside are clickable). */
  interactive: boolean
}

export interface TipApi {
  open: (tip: Tip, delay: number) => void
  close: (isImmediate?: boolean) => void
  hold: () => void
}
