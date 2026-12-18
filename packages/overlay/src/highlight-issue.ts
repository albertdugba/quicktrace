import { type Evidence, formatValue, type Issue, type Rect } from '@quicktrace/core'
import { drawArrow, drawBox, drawTag } from './highlight-shapes'

type RecordedShift = NonNullable<Evidence['shifts']>[number]

const MAX_DRAWN_SHIFTS = 4

/** Shifts were recorded at the scroll position of the moment; draw them where they are now. */
function toViewport(rect: Rect, shift: RecordedShift): Rect {
  return { ...rect, x: rect.x + shift.scrollX - scrollX, y: rect.y + shift.scrollY - scrollY }
}

/**
 * No ghost for elements that newly appeared (empty rect) or that had no
 * layout yet (recorded at the page origin).
 */
const hadPreviousLayout = ({ previous }: RecordedShift) =>
  previous.width > 0 && previous.height > 0 && !(previous.x <= 1 && previous.y <= 1)

/** Each moved element's old place dashed and its new place solid; one arrow, for the main mover only. */
export function paintShifts(
  context: CanvasRenderingContext2D,
  issue: Issue,
  shifts: RecordedShift[],
  color: string,
  grow: number,
) {
  for (const shift of shifts.slice(0, MAX_DRAWN_SHIFTS)) {
    const previous = toViewport(shift.previous, shift)
    const current = toViewport(shift.current, shift)
    const hasGhost = hadPreviousLayout(shift)

    if (hasGhost) drawBox(context, { rect: previous, color, dashed: true, grow: 0 })
    drawBox(context, { rect: current, color, dashed: false, grow })
    if (hasGhost && shift === shifts[0]) drawArrow(context, previous, current, color)
  }

  const main = shifts[0]!
  drawTag(context, toViewport(main.current, main), `Shifted · ${formatValue(issue.value, issue.unit)}`, color)
}

/** A box around every element the issue was seen on; the first one carries the label. */
export function paintElements(
  context: CanvasRenderingContext2D,
  issue: Issue,
  elements: Element[],
  color: string,
  grow: number,
) {
  const component = issue.element?.component
  const label = `${component ? `<${component}> · ` : ''}${formatValue(issue.value, issue.unit)}`

  elements.forEach((element, index) => {
    const rect = element.getBoundingClientRect()
    drawBox(context, { rect, color, dashed: false, grow })
    if (index === 0) drawTag(context, rect, label, color)
  })
}
