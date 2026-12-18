import { componentOf, type Issue, type IssueStore } from '@quicktrace/core'
import { paintElements, paintShifts } from './highlight-issue'
import { drawTag } from './highlight-shapes'
import { ACCENT, KIND_COLOR, SEVERITY_COLOR } from './theme'

interface Target {
  issue: Issue
  until: number // ms timestamp; Infinity while focused
}

const FLASH_MS = 1800

/**
 * Draws all highlights on one fixed canvas, so the host page's DOM is never
 * touched. Rects are read once per frame, and only while something is shown.
 */
export class HighlightLayer {
  readonly canvas: HTMLCanvasElement
  private context: CanvasRenderingContext2D
  private flashes = new Map<string, Target>()
  private focused: Target | null = null
  private inspecting = false
  private hovered: Element | null = null
  private raf = 0
  private start = performance.now()

  constructor(private store: IssueStore) {
    this.canvas = document.createElement('canvas')
    this.canvas.className = 'qt-highlights'
    this.context = this.canvas.getContext('2d')!
  }

  focus(issue: Issue | null) {
    if (issue && this.focused?.issue.id !== issue.id) this.start = performance.now()
    this.focused = issue ? { issue, until: Infinity } : null
    this.kick()
  }

  flash(issue: Issue) {
    this.flashes.set(issue.id, { issue, until: performance.now() + FLASH_MS })
    this.kick()
  }

  setInspecting(isInspecting: boolean) {
    this.inspecting = isInspecting
    this.kick()
  }

  setHovered(element: Element | null) {
    this.hovered = element
    this.kick()
  }

  /** Keep an outline on the element being measured in the panel. */
  pin(element: Element | null) {
    this.pinned = element
    this.kick()
  }
  private pinned: Element | null = null

  destroy() {
    cancelAnimationFrame(this.raf)
    this.canvas.remove()
  }

  private kick() {
    if (!this.raf) this.raf = requestAnimationFrame(this.draw)
  }

  private draw = (now: number) => {
    this.raf = 0
    const { canvas, context } = this
    const pixelRatio = devicePixelRatio || 1
    const width = innerWidth
    const height = innerHeight

    if (canvas.width !== Math.round(width * pixelRatio) || canvas.height !== Math.round(height * pixelRatio)) {
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
    }
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    context.clearRect(0, 0, width, height)

    if (this.inspecting) this.paintHeat()

    for (const [id, flash] of this.flashes) {
      if (flash.until <= now) this.flashes.delete(id)
      else if (this.focused?.issue.id !== id) this.paintIssue(flash.issue, Math.min(1, (flash.until - now) / 500), now)
    }
    if (this.focused) this.paintIssue(this.focused.issue, 1, now)
    if (this.inspecting && this.hovered?.isConnected) this.paintHovered(this.hovered)
    if (!this.inspecting && this.pinned?.isConnected) this.paintHovered(this.pinned)

    if (this.focused || this.flashes.size || this.inspecting || this.pinned) this.raf = requestAnimationFrame(this.draw)
  }

  /** In inspect mode, every element with an issue gets a quiet dashed outline. */
  private paintHeat() {
    const { context } = this
    for (const issue of this.store.list()) {
      for (const element of this.store.elementsFor(issue.id)) {
        const rect = element.getBoundingClientRect()
        if (rect.bottom < 0 || rect.top > innerHeight) continue
        const color = SEVERITY_COLOR[issue.severity]
        context.save()
        context.globalAlpha = 0.85
        context.setLineDash([4, 3])
        context.lineWidth = 1.5
        context.strokeStyle = color
        context.fillStyle = `${color}0f`
        context.beginPath()
        context.roundRect(rect.x, rect.y, rect.width, rect.height, 6)
        context.fill()
        context.stroke()
        context.setLineDash([])
        context.fillStyle = color
        context.beginPath()
        context.arc(rect.right - 1, rect.top + 1, 4, 0, Math.PI * 2)
        context.fill()
        context.restore()
      }
    }
  }

  private paintHovered(element: Element) {
    const rect = element.getBoundingClientRect()
    const { context } = this

    context.save()
    context.lineWidth = 1.5
    context.strokeStyle = ACCENT
    context.fillStyle = `${ACCENT}1f`
    context.beginPath()
    context.roundRect(rect.x, rect.y, rect.width, rect.height, 4)
    context.fill()
    context.stroke()
    context.restore()
    const component = componentOf(element)

    drawTag(this.context, rect, component ? `<${component}>` : element.tagName.toLowerCase(), ACCENT)
  }

  private paintIssue(issue: Issue, alpha: number, now: number) {
    const color = KIND_COLOR[issue.kind]
    const shifts = this.store.shiftsFor(issue.id)
    // Boxes start slightly larger and settle in: an ease-out over the first 260ms.
    const progress = Math.min(1, (now - this.start) / 260)
    const grow = (1 - progress) ** 3 * 10

    this.context.globalAlpha = alpha
    if (issue.kind === 'layout-shift' && shifts?.length) paintShifts(this.context, issue, shifts, color, grow)
    else paintElements(this.context, issue, this.store.elementsFor(issue.id), color, grow)
    this.context.globalAlpha = 1
  }
}
