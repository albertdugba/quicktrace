import { HOST_TAG, type Quicktrace } from '@quicktrace/core'
import { h, render } from 'preact'
import { App, type AppOptions } from './App'
import { HighlightLayer } from './highlights'
import { CSS } from './theme'

export type { AppOptions as OverlayOptions, Corner } from './App'
export type { HighlightMode } from './App'
export type { Theme } from './theme'

/**
 * Mounts the mascot, panel and highlight canvas inside a Shadow DOM host on
 * <html>. The host is a manual popover so it renders in the top layer, above
 * the app's own dialogs. Returns an unmount function.
 */
export function mount(qt: Quicktrace, options: AppOptions = {}): () => void {
  document.querySelector(HOST_TAG)?.remove()

  const host = document.createElement(HOST_TAG)
  const shadow = host.attachShadow({ mode: 'open' })

  const style = document.createElement('style')
  style.textContent = CSS
  const layer = new HighlightLayer(qt.store)
  const root = document.createElement('div')
  shadow.append(style, layer.canvas, root)

  const theme = (window as { __QUICKTRACE_THEME__?: string }).__QUICKTRACE_THEME__ ?? options.theme
  if (theme && theme !== 'system') host.setAttribute('data-theme', theme)
  document.documentElement.appendChild(host)
  if ('showPopover' in host) {
    host.setAttribute('popover', 'manual')
    try {
      host.showPopover()
    } catch {
      // Not connected or unsupported: fixed positioning + z-index still works.
    }
  }

  render(h(App, { qt, layer, options }), root)

  return () => {
    render(null, root)
    layer.destroy()
    host.remove()
  }
}
