import { HOST_TAG, type Quicktrace } from '@quicktrace/core'
import { h, render } from 'preact'
import { App, type AppOptions } from './app'
import { writeHostTheme } from './app/host-theme'
import { load } from './app/persist'
import { HighlightLayer } from './highlights'
import { CSS } from './theme'

export type { AppOptions as OverlayOptions, Corner, HighlightMode } from './app/types'
export { mountPanelFrame } from './frame/mount-frame'
export { mountShowcase, type ShowcaseOptions, type ShowcaseRecording } from './showcase/showcase'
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

  // A theme picked in the panel's menu outlasts the one the app passed in.
  const pageTheme = (window as { __QUICKTRACE_THEME__?: AppOptions['theme'] }).__QUICKTRACE_THEME__ ?? options.theme

  writeHostTheme(host, load().theme ?? pageTheme ?? 'system')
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
