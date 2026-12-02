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
}

export interface RecentShift {
  start: number
  value: number
  nodes: Array<WeakRef<Element>>
}

const MAX = 300

export const recent = {
  interactions: [] as RecentInteraction[],
  shifts: [] as RecentShift[],
  addInteraction(i: RecentInteraction) {
    this.interactions.push(i)
    if (this.interactions.length > MAX) this.interactions.shift()
  },
  addShift(s: RecentShift) {
    this.shifts.push(s)
    if (this.shifts.length > MAX) this.shifts.shift()
  },
}
