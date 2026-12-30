export type { Theme } from './tokens'
export { ACCENT, KIND_COLOR, RATING_COLOR, SEVERITY_COLOR } from './tokens'

import { arrivals } from './styles/arrivals'
import { base } from './styles/base'
import { detail } from './styles/detail'
import { dock } from './styles/dock'
import { element } from './styles/element'
import { fixChecks } from './styles/fix-checks'
import { inspectCursor } from './styles/inspect-cursor'
import { inspector } from './styles/inspector'
import { issueDetail } from './styles/issue-detail'
import { mascot } from './styles/mascot'
import { moments } from './styles/moments'
import { motion } from './styles/motion'
import { panelShell } from './styles/panel-shell'
import { story } from './styles/story'
import { thread } from './styles/thread'
import { toolbar } from './styles/toolbar'
import { tooltips } from './styles/tooltips'
import { tree } from './styles/tree'
import { visitList } from './styles/visit-list'
import { visitShell } from './styles/visit-shell'
import { visitTree } from './styles/visit-tree'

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
  thread,
  tree,
  fixChecks,
  inspector,
  element,
  visitShell,
  visitList,
  moments,
  arrivals,
  issueDetail,
  visitTree,
  story,
  motion,
].join('\n')
