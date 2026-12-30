export interface RecentInteraction {
  start: number
  duration: number
  name: string
  target: WeakRef<Element>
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
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
