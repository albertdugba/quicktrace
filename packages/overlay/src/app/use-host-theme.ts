import { HOST_TAG } from '@quicktrace/core'
import { useEffect, useState } from 'preact/hooks'
import type { Theme } from '../theme'
import { readHostTheme, writeHostTheme } from './host-theme'
import { save } from './persist'

/**
 * The overlay's theme, read from its host element so a theme set from code
 * (`setTheme`) shows in the menu too. Picking one in the menu is remembered.
 */
export function useHostTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(() => readHostTheme())

  useEffect(() => {
    const host = document.querySelector(HOST_TAG)
    if (!host) return
    const observer = new MutationObserver(() => setTheme(readHostTheme(host)))
    observer.observe(host, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])

  const choose = (next: Theme) => {
    const host = document.querySelector(HOST_TAG)
    if (host) writeHostTheme(host, next)
    save({ theme: next })
  }

  return [theme, choose]
}
