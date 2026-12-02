import { useState } from 'react'
import { FIXED } from '../fixed'
import { computeTotals, computeTotalsFast, type Line } from '../lib/pricing'

const LINES: Line[] = Array.from({ length: 5000 }, (_, i) => ({ price: 5 + (i % 97), qty: 1 + (i % 5), tax: 0.2 }))

/** Bug: a click handler runs heavy plain-JS work (no React involved). */
export function Checkout() {
  const [total, setTotal] = useState<number | null>(null)
  return (
    <main>
      <button onClick={() => setTotal(FIXED ? computeTotalsFast(LINES) : computeTotals(LINES))}>Calculate total</button>
      <p>Total: {total == null ? '—' : total.toFixed(2)}</p>
    </main>
  )
}
