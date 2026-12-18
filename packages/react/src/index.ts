/**
 * React adapter. Must load before react-dom (the bundler plugin injects it
 * first). Hooks into the React DevTools global hook to see every commit:
 * which components rendered, how long each took, and why.
 */
import { type FiberRoot, instrument } from 'bippy'
import { reportCapabilities } from './capabilities'
import { updaterNames } from './cause'
import { markUpdaters, priorityName, recordCommit, resolveCause } from './commit-log'
import type { Watch } from './model'
import { registerRenderSource } from './register'
import { scanCommit } from './scan'
import { reportSlowCommit } from './slow-render'

const watches = new Set<Watch>()

function onCommit(root: FiberRoot, priority: unknown) {
  const scan = scanCommit(root, watches)
  if (scan.byName.size === 0) return

  const aggregates = [...scan.byName.values()]
  const updaters = updaterNames(root)
  const cause = resolveCause(scan, aggregates, updaters)

  markUpdaters(aggregates, updaters)
  const commit = recordCommit(aggregates, cause, priorityName(priority))

  const qt = window.__QUICKTRACE__
  if (!qt) return

  registerRenderSource(qt, watches)
  reportCapabilities(qt, root, scan)
  if (scan.isTimed) void reportSlowCommit(qt, commit)
}

if (typeof window !== 'undefined') {
  instrument({
    name: 'quicktrace',
    onCommitFiberRoot(_rendererID, root, priority) {
      // Never let a Quicktrace bug break the app's commit.
      try {
        onCommit(root, priority)
      } catch (error) {
        console.debug('[quicktrace] skipped a React commit:', error)
      }
    },
  })
}
