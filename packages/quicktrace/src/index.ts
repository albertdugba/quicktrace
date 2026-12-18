import { type Quicktrace, type StartOptions, start } from '@quicktrace/core'
import type { OverlayOptions } from '@quicktrace/overlay'

export * from '@quicktrace/core'

export interface InitOptions extends StartOptions, OverlayOptions {
  /** Set to false to collect issues without showing the mascot. */
  overlay?: boolean
}

/**
 * Starts collecting immediately, then loads the overlay once the browser is
 * idle so the UI never competes with the page it is measuring.
 */
export function init(options: InitOptions = {}): Quicktrace {
  const qt = start(options)
  if (options.overlay !== false && !disabledByURL()) {
    const mountOverlay = () => import('@quicktrace/overlay').then((overlay) => overlay.mount(qt, options))
    if ('requestIdleCallback' in window) requestIdleCallback(mountOverlay, { timeout: 3000 })
    else setTimeout(mountOverlay, 1000)
  }
  return qt
}

function disabledByURL(): boolean {
  try {
    return new URLSearchParams(location.search).get('quicktrace') === 'off'
  } catch {
    return false
  }
}

export type Theme = 'system' | 'light' | 'dark'

/**
 * Switches the overlay between light, dark, or following the OS. Call it from
 * your app's own theme toggle so Quicktrace matches the page. Safe to call
 * before the overlay has mounted.
 */
export function setTheme(theme: Theme): void {
  ;(window as { __QUICKTRACE_THEME__?: Theme }).__QUICKTRACE_THEME__ = theme
  const host = document.querySelector('quicktrace-root')
  if (!host) return

  if (theme === 'system') host.removeAttribute('data-theme')
  else host.setAttribute('data-theme', theme)
}
