import type { SourceLocation } from '@quicktrace/core'

/**
 * Opens a source location in the developer's editor through the dev server
 * (Vite ships `/__open-in-editor`). Falls back to copying the path.
 */
export async function openInEditor(location: SourceLocation): Promise<boolean> {
  const target = `${location.file}:${location.line}:${location.column}`

  try {
    const response = await fetch(`/__open-in-editor?file=${encodeURIComponent(target)}`)
    if (response.ok) return true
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
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.cssText = 'position:fixed;opacity:0'
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    textarea.remove()
  }
}

export function shortFile(file: string): string {
  const parts = file.split('/')
  return parts.length > 3 ? `…/${parts.slice(-3).join('/')}` : file
}
