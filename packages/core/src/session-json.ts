/** A list saved earlier in this tab, or empty when storage is blocked or corrupt. */
export function readSessionList(key: string): unknown[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(key) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

/** Saves a list for later loads of this tab. */
export function writeSessionList(key: string, list: unknown[]): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(list))
  } catch {
    // Everything still works until the next reload.
  }
}
