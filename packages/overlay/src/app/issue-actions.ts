import type { Issue, Quicktrace } from '@quicktrace/core'
import type { HighlightLayer } from '../highlights'
import type { PanelProps } from '../panel/types'

type IssueActions = Pick<
  PanelProps,
  'onHover' | 'onReveal' | 'onIgnore' | 'onCheckFix' | 'onDismissCheck' | 'onClear' | 'elementsFor' | 'watchElement'
>

interface IssueActionsOptions {
  qt: Quicktrace
  layer: HighlightLayer
  selected: Issue | null
  onIgnored: () => void
}

/** What the panel can do to issues and the page, wired to the store and the highlight layer. */
export function issueActions({ qt, layer, selected, onIgnored }: IssueActionsOptions): IssueActions {
  return {
    onHover: (issue) => !selected && layer.focus(issue),
    onReveal(issue) {
      qt.store.elementsFor(issue.id)[0]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      layer.focus(issue)
    },
    onIgnore(issue) {
      qt.store.ignore(issue.id)
      onIgnored()
    },
    onCheckFix: (issue) => qt.fixChecks.start(issue),
    onDismissCheck: (id) => qt.fixChecks.dismiss(id),
    onClear: () => qt.store.clear(),
    elementsFor: (id) => qt.store.elementsFor(id),
    watchElement: qt.watchElement,
  }
}
