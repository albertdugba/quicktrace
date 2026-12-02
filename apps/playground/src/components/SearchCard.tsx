/** @jsxImportSource preact */
import { useState } from 'preact/hooks'

const rows = Array.from({ length: 40_000 }, (_, i) => `customer-${i}-${Math.random().toString(36).slice(2)}`)

export function SearchCard() {
  const [matches, setMatches] = useState<number>()

  function filterRows(query: string) {
    let count = 0
    for (let pass = 0; pass < 14; pass++) {
      count = rows.filter((r) => r.includes(query) && r.split('-').join('').length > 3).length
    }
    setMatches(count)
  }

  return (
    <article class="card">
      <h2>Slow typing</h2>
      <p>Every keystroke re-filters 40k rows synchronously.</p>
      <input
        id="search"
        placeholder="Type to filter…"
        autocomplete="off"
        onInput={(e) => filterRows((e.target as HTMLInputElement).value)}
      />
      <output>{matches === undefined ? '' : `${matches.toLocaleString()} matches`}</output>
    </article>
  )
}
