/** An issue's id, derived from its fingerprint so it survives reloads. */
export function issueIdOf(fingerprint: string): string {
  return `qt_${hash(fingerprint, 0x811c9dc5)}${hash(fingerprint, 0x01000193)}`
}

// FNV-1a with two seeds, for 64 bits.
function hash(text: string, seed: number): string {
  let state = seed
  for (let index = 0; index < text.length; index++) {
    state ^= text.charCodeAt(index)
    state = Math.imul(state, 0x01000193)
  }
  return (state >>> 0).toString(36).padStart(7, '0')
}
