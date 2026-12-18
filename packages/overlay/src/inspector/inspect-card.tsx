/** @jsxImportSource preact */
import { componentOf, formatValue, type Issue, sourceOf } from '@quicktrace/core'
import { shortFile } from '../actions'
import { Icon } from '../icons'

/** The element under the cursor, where it is, and the issues seen on or inside it. */
export interface Hover {
  element: Element
  rect: DOMRect
  issues: Issue[]
}

const CARD_WIDTH = 320
const CARD_HEIGHT_ESTIMATE = 150
const EDGE_GAP = 8
const MAX_LISTED_ISSUES = 4

/** Below the element when it fits, else above; always inside the viewport. */
function cardPosition(rect: DOMRect) {
  const isBelow = rect.bottom + CARD_HEIGHT_ESTIMATE < innerHeight

  return {
    left: `${Math.max(EDGE_GAP, Math.min(rect.left, innerWidth - CARD_WIDTH - EDGE_GAP))}px`,
    top: isBelow ? `${rect.bottom + EDGE_GAP}px` : `${Math.max(EDGE_GAP, rect.top - EDGE_GAP)}px`,
    transform: isBelow ? undefined : 'translateY(-100%)',
  }
}

function IssueLines({ issues }: { issues: Issue[] }) {
  if (!issues.length) {
    return (
      <div class="qt-ic-ok">
        <Icon.check2 /> No issues recorded here
      </div>
    )
  }

  return (
    <>
      {issues.slice(0, MAX_LISTED_ISSUES).map((issue) => (
        <div class="qt-ic-issue">
          <span class={`dot ${issue.severity}`} />
          <span class="t">{issue.title}</span>
          <span class="v num">{formatValue(issue.value, issue.unit)}</span>
        </div>
      ))}
    </>
  )
}

/** The card beside the hovered element: its component, tag, size, source and issues. */
export function InspectCard({ hover }: { hover: Hover }) {
  const { element, rect, issues } = hover
  const component = componentOf(element)
  const source = sourceOf(element)
  const tag = element.tagName.toLowerCase()
  const id = element.id ? `#${element.id}` : ''

  return (
    <div class="qt-inspect-card surface" style={cardPosition(rect)} key={tag + id + rect.left + rect.top}>
      <div class="qt-ic-top">
        {component ? <span class="qt-ic-comp mono">&lt;{component}&gt;</span> : null}
        <span class="qt-ic-tag mono">
          {tag}
          {id}
        </span>
        <span class="qt-ic-size mono num">
          {Math.round(rect.width)}×{Math.round(rect.height)}
        </span>
      </div>
      {source ? (
        <div class="qt-ic-file mono">
          {shortFile(source.file)}:{source.line}
        </div>
      ) : (
        <div class="qt-ic-file">No source info (build plugin not active)</div>
      )}
      <div class="qt-ic-issues">
        <IssueLines issues={issues} />
      </div>
      <div class="qt-ic-hint">
        <span>
          <kbd>Click</kbd> measure this element
        </span>
        {source && (
          <span>
            <kbd>⌘ Click</kbd> open in editor
          </span>
        )}
      </div>
    </div>
  )
}
