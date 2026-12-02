import { useMemo, useState } from 'react'
import { FIXED } from '../fixed'

const RAW = Array.from({ length: 5000 }, (_, i) => Math.sin(i / 20) * 50 + 50)

function smooth(points: number[]): number[] {
  // @bug (function)
  const out = new Array<number>(points.length).fill(0)
  for (let i = 0; i < points.length; i++) {
    for (let j = 0; j < points.length; j++) out[i]! += points[j]! * Math.exp(-((i - j) ** 2) / 800) // @bug
  }
  return out
}

function Chart({ points, dark }: { points: number[]; dark: boolean }) {
  const smoothed = FIXED ? useMemo(() => smooth(points), [points]) : smooth(points) // @bug
  const path = smoothed.map((v, i) => `${i === 0 ? 'M' : 'L'}${(i / smoothed.length) * 600},${200 - v}`).join('')
  return (
    <svg width={600} height={220} style={{ background: dark ? '#111' : '#fafafa' }}>
      <path d={path} stroke={dark ? '#9cf' : '#36c'} fill="none" />
    </svg>
  )
}

/** Bug: the chart recomputes an O(n²) smoothing on every render, even for a theme toggle. */
export function Dashboard() {
  const [dark, setDark] = useState(false)
  return (
    <main>
      <button onClick={() => setDark((d) => !d)}>Toggle chart theme</button>
      <Chart points={RAW} dark={dark} />
    </main>
  )
}
