import type { SourceLocation } from '@quicktrace/core'

/**
 * Opens a source location in the developer's editor through the dev server
 * (Vite ships `/__open-in-editor`). Falls back to copying the path.
 */
export async function openInEditor(loc: SourceLocation): Promise<boolean> {
  const target = `${loc.file}:${loc.line}:${loc.column}`
  try {
    const res = await fetch(`/__open-in-editor?file=${encodeURIComponent(target)}`)
    if (res.ok) return true
  } catch {
    // fall through
  }
  await copyText(target)
  return false
}

export async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.cssText = 'position:fixed;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
}

export function shortFile(file: string): string {
  const parts = file.split('/')
  return parts.length > 3 ? `…/${parts.slice(-3).join('/')}` : file
}
