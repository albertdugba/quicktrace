import type { Issue } from '@quicktrace/core'
import { useEffect, useState } from 'preact/hooks'
import type { PanelProps } from '../../panel/types'
import type { Moment } from './moments'
import { resolveShown } from './shown'

export function useShown(props: PanelProps, moments: Moment[], isWide: boolean) {
  const [lastId, setLastId] = useState<string>()
  const { selected, focusedElement, fixChecks, onSelect } = props
  const shown = resolveShown({ selected, hasElement: !!focusedElement, lastId, moments, fixChecks, isWide })
  const shownIssueId = shown?.type === 'fix' ? shown.issue.id : undefined

  useEffect(() => {
    if (shownIssueId) setLastId(shownIssueId)
  }, [shownIssueId])

  const select = (issue: Issue | null) => {
    setLastId(issue?.id)
    onSelect(issue)
  }
  const showProof = (id: string) => {
    onSelect(null)
    setLastId(id)
  }

  return { shown, select, showProof }
}
