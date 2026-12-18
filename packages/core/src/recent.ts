/**
 * A short memory of what happened on the page, kept with the nodes involved, so
 * the inspector can answer "what about this element?" for things that were not
 * slow enough to become issues: every interaction (16ms and up) and every shift.
 */

export interface RecentInteraction {
  start: number
  duration: number
  name: string
  target: WeakRef<Element>
  /** How the target read when it was used: React often replaces the node before anyone asks. */
  label: string
  selector: string
  component?: string
}

export interface RecentShift {
  start: number
  value: number
  nodes: Array<WeakRef<Element>>
}

const MAX = 300

const listeners = new Set<() => void>()

export const recent = {
  interactions: [] as RecentInteraction[],
  shifts: [] as RecentShift[],
  addInteraction(interaction: RecentInteraction) {
    this.interactions.push(interaction)
    if (this.interactions.length > MAX) this.interactions.shift()
    for (const listener of listeners) listener()
  },
  addShift(shift: RecentShift) {
    this.shifts.push(shift)
    if (this.shifts.length > MAX) this.shifts.shift()
    for (const listener of listeners) listener()
  },
  /** Called after every new interaction or shift. */
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
