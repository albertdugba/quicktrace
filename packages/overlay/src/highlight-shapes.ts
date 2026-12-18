/** Canvas shapes the highlight layer draws: element boxes, shift arrows and value tags. */
import type { Rect } from '@quicktrace/core'

const FONT = '600 11px Inter, ui-sans-serif, system-ui, sans-serif'

export interface BoxOptions {
  rect: Rect
  color: string
  dashed: boolean
  grow: number
}

export function drawBox(context: CanvasRenderingContext2D, { rect, color, dashed, grow }: BoxOptions): void {
  context.save()
  context.lineWidth = 2
  context.strokeStyle = color
  // Page-sized elements (a layout root) get an outline, not a screen-wide tint.
  const isHuge = rect.width * rect.height > innerWidth * innerHeight * 0.4

  context.fillStyle = color + (dashed || isHuge ? '08' : '1c')
  if (dashed) context.setLineDash([5, 4])
  context.shadowColor = `${color}66`
  context.shadowBlur = dashed ? 0 : 12
  context.beginPath()
  context.roundRect(rect.x - grow, rect.y - grow, rect.width + grow * 2, rect.height + grow * 2, 6)
  context.fill()
  context.shadowBlur = 0
  context.stroke()
  context.restore()
}

export function drawArrow(context: CanvasRenderingContext2D, from: Rect, to: Rect, color: string): void {
  const fromX = from.x + from.width / 2
  const fromY = from.y + from.height / 2
  const toX = to.x + to.width / 2
  const toY = to.y + to.height / 2
  if (Math.hypot(toX - fromX, toY - fromY) < 8) return

  const angle = Math.atan2(toY - fromY, toX - fromX)

  context.save()
  context.strokeStyle = color
  context.fillStyle = color
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(fromX, fromY)
  context.lineTo(toX, toY)
  context.stroke()
  context.beginPath()
  context.moveTo(toX, toY)
  context.lineTo(toX - 9 * Math.cos(angle - 0.45), toY - 9 * Math.sin(angle - 0.45))
  context.lineTo(toX - 9 * Math.cos(angle + 0.45), toY - 9 * Math.sin(angle + 0.45))
  context.closePath()
  context.fill()
  context.restore()
}

/** Small pill label attached to the top-left corner of a rect. */
export function drawTag(context: CanvasRenderingContext2D, rect: Rect, text: string, color: string): void {
  context.save()
  context.font = FONT
  const width = context.measureText(text).width + 14
  const height = 20
  const left = Math.max(4, Math.min(rect.x, innerWidth - width - 4))
  const top = rect.y - height - 6 < 4 ? rect.y + rect.height + 6 : rect.y - height - 6

  context.fillStyle = color
  context.shadowColor = 'rgb(0 0 0 / 0.3)'
  context.shadowBlur = 8
  context.shadowOffsetY = 2
  context.beginPath()
  context.roundRect(left, top, width, height, 6)
  context.fill()
  context.shadowColor = 'transparent'
  context.fillStyle = '#0b0b12'
  context.textBaseline = 'middle'
  context.fillText(text, left + 7, top + height / 2 + 0.5)
  context.restore()
}
