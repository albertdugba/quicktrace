import { useMemo, useState } from 'preact/hooks'
import type { PanelSize } from '../resize'
import { load, type PanelStyle, save } from './persist'
import type { AppOptions, Corner } from './types'

/** Panel settings the user chose, remembered across reloads. */
export interface Settings {
  isLive: boolean
  setLive: (isLive: boolean) => void
  corner: Corner
  setCorner: (corner: Corner) => void
  size: PanelSize
  /** `isDone` marks the end of a drag: only then is the size saved. */
  setSize: (size: PanelSize, isDone: boolean) => void
  panelStyle: PanelStyle
  setPanelStyle: (style: PanelStyle) => void
}

export function useSettings(options: AppOptions): Settings {
  const persisted = useMemo(load, [])
  const [isLive, setLive] = useState(persisted.live ?? options.highlights === 'live')
  const [corner, setCorner] = useState<Corner>(persisted.corner ?? options.position ?? 'bottom-left')
  const [size, setSize] = useState<PanelSize>(persisted.size ?? {})
  const [panelStyle, setPanelStyle] = useState<PanelStyle>(persisted.panelStyle ?? 'visit')

  return {
    isLive,
    setLive(next) {
      setLive(next)
      save({ live: next })
    },
    corner,
    setCorner(next) {
      setCorner(next)
      save({ corner: next })
    },
    size,
    setSize(next, isDone) {
      setSize(next)
      if (isDone) save({ size: next })
    },
    panelStyle,
    setPanelStyle(next) {
      setPanelStyle(next)
      save({ panelStyle: next })
    },
  }
}
