import { isOwnNode } from '../dom'
import { supports } from '../loaf'
import type { CollectorContext } from './context'
import { addRead, type CallSite, type ReflowRead } from './reflow/call-sites'
import { type TimedRead, wrapLayoutReads } from './reflow/layout-wrappers'
import { reportCallSite } from './reflow/report-site'

const MIN_READ_MS = 0.03

export type ReflowCapture = 'auto' | 'always' | 'off'

export function collectReflows(context: CollectorContext, mode: ReflowCapture = 'auto'): () => void {
  const sites = new Map<string, CallSite>()
  const restorers: Array<() => void> = []
  let isRecording = false
  let isFlushQueued = false
  let isInstalled = false

  async function flush() {
    isFlushQueued = false
    const batch = [...sites.values()]

    sites.clear()

    const end = performance.now()
    const budget = context.thresholds['forced-reflow'].needsImprovement

    for (const site of batch) {
      if (site.totalMs >= budget) await reportCallSite(context, site, end)
    }
  }

  function queueFlush() {
    if (isFlushQueued) return
    isFlushQueued = true
    setTimeout(() => void flush(), 0)
  }

  function record(read: ReflowRead) {
    if (isRecording || (read.target instanceof Node && isOwnNode(read.target))) return

    isRecording = true
    try {
      if (addRead(sites, read)) queueFlush()
    } finally {
      isRecording = false
    }
  }

  function time({ api, target, run, wrapper }: TimedRead) {
    const startedAt = performance.now()
    const value = run()
    const duration = performance.now() - startedAt

    if (duration >= MIN_READ_MS) record({ api, target, duration, wrapper })

    return value
  }

  function install() {
    if (isInstalled || mode === 'off') return
    isInstalled = true
    restorers.push(...wrapLayoutReads(time))
  }

  context.armReflowCapture = install
  if (mode === 'always' || !supports('long-animation-frame')) install()

  return () => {
    for (const restore of restorers) restore()
  }
}
