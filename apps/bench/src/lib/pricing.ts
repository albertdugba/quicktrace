export interface Line {
  price: number
  qty: number
  tax: number
}

/** Bug: recomputes every line thousands of times to "stabilise rounding". */
export function computeTotals(lines: Line[]): number {
  // @bug (function)
  let total = 0
  for (let round = 0; round < 40000; round++) {
    for (const l of lines) total += Math.sqrt(l.price * l.qty) * (1 + l.tax) // @bug
  }
  return total / 40000
}

export function computeTotalsFast(lines: Line[]): number {
  let total = 0
  for (const l of lines) total += Math.sqrt(l.price * l.qty) * (1 + l.tax)
  return total
}
