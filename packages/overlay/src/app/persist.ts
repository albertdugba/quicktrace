import type { PanelSize } from '../resize'
import type { Theme } from '../theme'
import type { Corner } from './types'

const STORAGE_KEY = 'quicktrace:ui'

export interface Persisted {
  corner?: Corner
  live?: boolean
  size?: PanelSize
  panelStyle?: PanelStyle
  theme?: Theme
}

/** The timeline panel, or the list-first panel it replaces (kept while the new one settles). */
export type PanelStyle = 'visit' | 'classic'

export function load(): Persisted {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Persisted
  } catch {
    return {}
  }
}

/** Merges into what's stored. Blocked storage is fine: the UI just won't remember. */
export function save(value: Persisted) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...load(), ...value }))
  } catch {}
}
