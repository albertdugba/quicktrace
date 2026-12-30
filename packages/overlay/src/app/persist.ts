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

export type PanelStyle = 'visit' | 'classic'

export function load(): Persisted {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Persisted
  } catch {
    return {}
  }
}

/** Merges into what's stored, so each caller saves only its own fields. */
export function save(value: Persisted) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...load(), ...value }))
  } catch {}
}
