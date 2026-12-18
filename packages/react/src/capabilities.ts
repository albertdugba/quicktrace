import type { Quicktrace } from '@quicktrace/core'
import { detectReactBuildType, type FiberRoot, getRenderer } from 'bippy'

export interface CommitFacts {
  isTimed: boolean
  isStrict: boolean
  isCompiled: boolean
}

const known = { isReported: false, isStrict: false, isCompiled: false }

/** Reports the running React's build and features once, and again when a commit reveals more. */
export function reportCapabilities(qt: Quicktrace, root: FiberRoot, facts: CommitFacts) {
  const isNew = !known.isReported || (facts.isStrict && !known.isStrict) || (facts.isCompiled && !known.isCompiled)
  if (!isNew) return

  known.isReported = true
  known.isStrict ||= facts.isStrict
  known.isCompiled ||= facts.isCompiled
  const renderer = getRenderer(root.current)
  const type = renderer ? detectReactBuildType(renderer) : 'production'

  qt.setCapabilities({
    react: {
      version: (renderer as { version?: string } | null)?.version,
      // A production renderer that still records timings is react-dom/profiling.
      build: buildType(type, facts.isTimed),
      timings: facts.isTimed,
      strictMode: known.isStrict,
      compiler: known.isCompiled,
    },
  })
}

function buildType(type: string, isTimed: boolean) {
  if (type === 'development') return 'development'
  if (isTimed) return 'profiling'
  return 'production'
}
