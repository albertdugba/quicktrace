import { componentOf, formatValue, type Issue, type IssueStore, type Rect } from '@quicktrace/core'
import { ACCENT, KIND_COLOR, SEVERITY_COLOR } from './theme'

interface Target {
  issue: Issue
  until: number // ms timestamp; Infinity while focused
}

const FLASH_MS = 1800
const FONT = '600 11px Inter, ui-sans-serif, system-ui, sans-serif'

/**
 * Draws all highlights on one fixed canvas, so the host page's DOM is never
 * touched. Rects are read once per frame, and only while something is shown.
 */
export class HighlightLayer {
  readonly canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private flashes = new Map<string, Target>()
  private focused: Target | null = null
  private inspecting = false
  private hovered: Element | null = null
  private raf = 0
  private start = performance.now()

  constructor(private store: IssueStore) {
    this.canvas = document.createElement('canvas')
    this.canvas.className = 'qt-highlights'
    this.ctx = this.canvas.getContext('2d')!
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

  setInspecting(on: boolean) {
    this.inspecting = on
    this.kick()
  }

  setHovered(el: Element | null) {
    this.hovered = el
    this.kick()
  }

  /** Keep an outline on the element being measured in the panel. */
  pin(el: Element | null) {
    this.pinned = el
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
    const { canvas, ctx } = this
    const dpr = devicePixelRatio || 1
    const w = innerWidth
    const h = innerHeight
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    if (this.inspecting) this.paintHeat()

    for (const [id, t] of this.flashes) {
      if (t.until <= now) this.flashes.delete(id)
      else if (this.focused?.issue.id !== id) this.paintIssue(t.issue, Math.min(1, (t.until - now) / 500), now)
    }
    if (this.focused) this.paintIssue(this.focused.issue, 1, now)
    if (this.inspecting && this.hovered?.isConnected) this.paintHovered(this.hovered)
    if (!this.inspecting && this.pinned?.isConnected) this.paintHovered(this.pinned)

    if (this.focused || this.flashes.size || this.inspecting || this.pinned) this.raf = requestAnimationFrame(this.draw)
  }

  /** In inspect mode, every element with an issue gets a quiet dashed outline. */
  private paintHeat() {
    const { ctx } = this
    for (const issue of this.store.list()) {
      for (const el of this.store.elementsFor(issue.id)) {
        const r = el.getBoundingClientRect()
        if (r.bottom < 0 || r.top > innerHeight) continue
        const color = SEVERITY_COLOR[issue.severity]
        ctx.save()
        ctx.globalAlpha = 0.85
        ctx.setLineDash([4, 3])
        ctx.lineWidth = 1.5
        ctx.strokeStyle = color
        ctx.fillStyle = color + '0f'
        ctx.beginPath()
        ctx.roundRect(r.x, r.y, r.width, r.height, 6)
        ctx.fill()
        ctx.stroke()
        ctx.setLineDash([])
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(r.right - 1, r.top + 1, 4, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }
  }

  private paintHovered(el: Element) {
    const r = el.getBoundingClientRect()
    const { ctx } = this
    ctx.save()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = ACCENT
    ctx.fillStyle = ACCENT + '1f'
    ctx.beginPath()
    ctx.roundRect(r.x, r.y, r.width, r.height, 4)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
    const comp = componentOf(el)
    this.tag(r, comp ? `<${comp}>` : el.tagName.toLowerCase(), ACCENT)
  }

  private paintIssue(issue: Issue, alpha: number, now: number) {
    const color = KIND_COLOR[issue.kind]
    const elements = this.store.elementsFor(issue.id)
    const shifts = this.store.shiftsFor(issue.id)
    const { ctx } = this
    // A short "lock-on" animation when an issue is first focused.
    const t = Math.min(1, (now - this.start) / 260)
    const grow = (1 - t) ** 3 * 10
    ctx.globalAlpha = alpha

    if (issue.kind === 'layout-shift' && shifts?.length) {
      for (const s of shifts.slice(0, 4)) {
        const dx = s.scrollX - scrollX
        const dy = s.scrollY - scrollY
        const prev = { ...s.previous, x: s.previous.x + dx, y: s.previous.y + dy }
        const curr = { ...s.current, x: s.current.x + dx, y: s.current.y + dy }
        // No ghost for elements that newly appeared (empty rect) or that had no
        // layout yet (recorded at the page origin). One arrow, for the main mover only.
        const raw = s.previous
        const hadPrev = raw.width > 0 && raw.height > 0 && !(raw.x <= 1 && raw.y <= 1)
        if (hadPrev) this.box(prev, color, true, 0)
        this.box(curr, color, false, grow)
        if (hadPrev && s === shifts[0]) this.arrow(prev, curr, color)
      }
      const first = shifts[0]!
      this.tag(
        { ...first.current, x: first.current.x + first.scrollX - scrollX, y: first.current.y + first.scrollY - scrollY },
        `Shifted · ${formatValue(issue.value, issue.unit)}`,
        color,
      )
    } else {
      elements.forEach((el, i) => {
        const r = el.getBoundingClientRect()
        this.box(r, color, false, grow)
        if (i === 0) {
          const comp = issue.element?.component
          this.tag(r, `${comp ? `<${comp}> · ` : ''}${formatValue(issue.value, issue.unit)}`, color)
        }
      })
    }
    ctx.globalAlpha = 1
  }

  private box(r: Rect, color: string, dashed: boolean, grow: number) {
    const { ctx } = this
    ctx.save()
    ctx.lineWidth = 2
    ctx.strokeStyle = color
    // Page-sized elements (a layout root) get an outline, not a screen-wide tint.
    const huge = r.width * r.height > innerWidth * innerHeight * 0.4
    ctx.fillStyle = color + (dashed || huge ? '08' : '1c')
    if (dashed) ctx.setLineDash([5, 4])
    ctx.shadowColor = color + '66'
    ctx.shadowBlur = dashed ? 0 : 12
    ctx.beginPath()
    ctx.roundRect(r.x - grow, r.y - grow, r.width + grow * 2, r.height + grow * 2, 6)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.stroke()
    ctx.restore()
  }

  private arrow(from: Rect, to: Rect, color: string) {
    const fx = from.x + from.width / 2
    const fy = from.y + from.height / 2
    const tx = to.x + to.width / 2
    const ty = to.y + to.height / 2
    if (Math.hypot(tx - fx, ty - fy) < 8) return
    const { ctx } = this
    const angle = Math.atan2(ty - fy, tx - fx)
    ctx.save()
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(fx, fy)
    ctx.lineTo(tx, ty)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(tx, ty)
    ctx.lineTo(tx - 9 * Math.cos(angle - 0.45), ty - 9 * Math.sin(angle - 0.45))
    ctx.lineTo(tx - 9 * Math.cos(angle + 0.45), ty - 9 * Math.sin(angle + 0.45))
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  /** Small pill label attached to the top-left corner of a rect. */
  private tag(r: Rect, text: string, color: string) {
    const { ctx } = this
    ctx.save()
    ctx.font = FONT
    const w = ctx.measureText(text).width + 14
    const h = 20
    const x = Math.max(4, Math.min(r.x, innerWidth - w - 4))
    const y = r.y - h - 6 < 4 ? r.y + r.height + 6 : r.y - h - 6
    ctx.fillStyle = color
    ctx.shadowColor = 'rgb(0 0 0 / 0.3)'
    ctx.shadowBlur = 8
    ctx.shadowOffsetY = 2
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 6)
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.fillStyle = '#0b0b12'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, x + 7, y + h / 2 + 0.5)
    ctx.restore()
  }
}
