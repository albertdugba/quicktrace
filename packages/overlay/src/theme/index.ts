export type { Theme } from './tokens'
export { ACCENT, KIND_COLOR, RATING_COLOR, SEVERITY_COLOR } from './tokens'

import { base } from './styles/base'
import { detail } from './styles/detail'
import { dock } from './styles/dock'
import { element } from './styles/element'
import { inspectCursor } from './styles/inspect-cursor'
import { inspector } from './styles/inspector'
import { mascot } from './styles/mascot'
import { motion } from './styles/motion'
import { panelShell } from './styles/panel-shell'
import { story } from './styles/story'
import { toolbar } from './styles/toolbar'
import { tooltips } from './styles/tooltips'
import { tree } from './styles/tree'

/** The overlay stylesheet, in cascade order. */
export const CSS = [
  base,
  mascot,
  dock,
  panelShell,
  detail,
  tooltips,
  inspectCursor,
  toolbar,
  tree,
  inspector,
  element,
  story,
  motion,
].join('\n')
