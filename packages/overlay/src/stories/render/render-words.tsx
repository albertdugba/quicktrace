/** @jsxImportSource preact */
import { Code } from '../primitives'

/** Why a component re-rendered, in words; undefined when React didn't say. */
export function renderReason(reasons: string[]) {
  if (reasons.includes('context')) return 'the context they read changed'

  const changedProperty = reasons.find((reason) => reason.startsWith('props.'))

  if (changedProperty) {
    return (
      <>
        prop <Code>{changedProperty.slice('props.'.length)}</Code> changed
      </>
    )
  }

  if (reasons.includes('parent')) return 'their parent re-rendered'
  if (reasons.includes('state')) return 'their own state changed'

  return undefined
}

export function triggerLabel(isMount: boolean, trigger: string | undefined) {
  if (isMount) return 'First render'
  if (trigger) return <>&lt;{trigger}&gt; state</>
  return 'State change'
}

export function triggerStep(isMount: boolean, trigger: string | undefined) {
  if (isMount) return 'The page rendered for the first time'
  if (!trigger) return 'State changed'

  return (
    <>
      State changed in <Code>&lt;{trigger}&gt;</Code>
    </>
  )
}
