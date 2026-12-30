/** A list saved earlier in this tab. Storage can be blocked or corrupt: then empty. */
export function readSessionList(key: string): unknown[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(key) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

/** Saves a list for later loads of this tab. Returns quietly when storage is full or disabled. */
export function writeSessionList(key: string, list: unknown[]): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(list))
  } catch {
    // Everything still works until the next reload.
  }
}
