import { HOST_TAG } from '@quicktrace/core'
import { h, render } from 'preact'
import { writeHostTheme } from '../app/host-theme'
import { CSS, type Theme } from '../theme'
import { FrameApp } from './frame-app'

// Inside its frame the panel is the whole document: no corner offsets, shadow or entry animation.
const FRAME_CSS = `
.qt-panel { height: 100vh !important; max-height: none !important; border: 0; border-radius: 0; box-shadow: none; animation: none; }
`

/**
 * Renders the panel as the whole document of the cross-site frame the page
 * embeds. Same Shadow DOM and stylesheet as in the page, so the panel looks
 * the same; only the page named in `?parent=` may talk to it.
 */
export function mountPanelFrame(): void {
  const parentOrigin = new URLSearchParams(location.search).get('parent')
  if (!parentOrigin || parent === window) return

  const host = document.createElement(HOST_TAG)
  const shadow = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  const root = document.createElement('div')

  style.textContent = CSS + FRAME_CSS
  shadow.append(style, root)
  document.body.append(host)

  const onTheme = (theme: Theme) => writeHostTheme(host, theme)

  render(h(FrameApp, { parentOrigin, onTheme }), root)
}
