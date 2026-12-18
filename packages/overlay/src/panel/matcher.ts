/** Plain text, or /regex/ like React DevTools' search box. */
export function matcher(query: string): (text: string) => boolean {
  const trimmed = query.trim()
  if (!trimmed) return () => true

  const regexParts = /^\/(.+)\/([a-z]*)$/.exec(trimmed)

  if (regexParts) {
    try {
      const pattern = new RegExp(regexParts[1]!, regexParts[2]!.includes('i') ? regexParts[2] : `${regexParts[2]}i`)
      return (text) => pattern.test(text)
    } catch {
      /* fall through to text */
    }
  }
  const lower = trimmed.toLowerCase()

  return (text) => text.toLowerCase().includes(lower)
}
