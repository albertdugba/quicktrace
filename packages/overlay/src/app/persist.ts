import type { PanelSize } from '../resize'
import type { Corner } from './types'

const STORAGE_KEY = 'quicktrace:ui'

export interface Persisted {
  corner?: Corner
  live?: boolean
  size?: PanelSize
}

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
