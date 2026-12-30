import type { ComponentChildren } from 'preact'

export interface Tip {
  content: ComponentChildren
  anchor: Element
  kind: 'label' | 'card'
  interactive: boolean
}

export interface TipApi {
  open: (tip: Tip, delay: number) => void
  close: (isImmediate?: boolean) => void
  hold: () => void
}
