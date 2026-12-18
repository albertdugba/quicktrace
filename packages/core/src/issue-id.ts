/**
 * An issue's id, derived from its fingerprint so it survives reloads: an agent
 * can hold on to `qt_…` while its edits reload the page.
 */
export function issueIdOf(fingerprint: string): string {
  return `qt_${hash(fingerprint, 0x811c9dc5)}${hash(fingerprint, 0x01000193)}`
}

// FNV-1a with two seeds: 64 bits keeps collisions out of reach for a page's few hundred issues.
function hash(text: string, seed: number): string {
  let state = seed
  for (let index = 0; index < text.length; index++) {
    state ^= text.charCodeAt(index)
    state = Math.imul(state, 0x01000193)
  }
  return (state >>> 0).toString(36).padStart(7, '0')
}
