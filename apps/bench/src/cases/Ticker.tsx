import { useEffect, useState } from 'react'
import { FIXED } from '../fixed'

const GRID = Array.from({ length: 150 }, (_, r) => Array.from({ length: 30 }, (_, c) => `${r}:${c}`))

function Cell({ label }: { label: string }) {
  return <td>{label}</td>
}

function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  return now
}

function Clock() {
  const now = useNow()
  return <p>{new Date(now).toLocaleTimeString()}</p>
}

function Grid() {
  return (
    <table>
      <tbody>
        {GRID.map((row, r) => (
          <tr key={r}>
            {row.map((label) => (
              <Cell key={label} label={label} />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function BuggyTicker() {
  const now = useNow() // @bug
  return (
    <main>
      <p>{new Date(now).toLocaleTimeString()}</p>
      <table>
        <tbody>
          {GRID.map((row, r) => (
            <tr key={r}>
              {row.map((label) => (
                <Cell key={label} label={label} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}

/** Bug: a clock's state lives in the parent of a 4,500-cell grid, re-rendering it 4× a second. */
export function Ticker() {
  if (FIXED)
    return (
      <main>
        <Clock />
        <Grid />
      </main>
    )
  return <BuggyTicker />
}
