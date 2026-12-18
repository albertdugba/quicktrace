import { HOST_TAG } from '@quicktrace/core'
import type { Theme } from '../theme'

/** The theme the overlay host is showing: its `data-theme`, or 'system' when it follows the OS. */
export function readHostTheme(host: Element | null = document.querySelector(HOST_TAG)): Theme {
  const theme = host?.getAttribute('data-theme')
  return theme === 'light' || theme === 'dark' ? theme : 'system'
}

/** Shows `theme` on the host; 'system' hands it back to `prefers-color-scheme`. */
export function writeHostTheme(host: Element, theme: Theme): void {
  if (theme === 'system') host.removeAttribute('data-theme')
  else host.setAttribute('data-theme', theme)
}
