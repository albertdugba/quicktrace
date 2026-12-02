import { createContext, memo, useContext, useDeferredValue, useMemo, useState } from 'react'
import { FIXED } from '../fixed'

const PEOPLE = Array.from({ length: 10000 }, (_, i) => ({
  id: i,
  name: `person-${i.toString(36)}`,
  email: `user${i}@example.com`,
}))
const QueryContext = createContext('')

function Row({ person }: { person: (typeof PEOPLE)[number] }) {
  const query = useContext(QueryContext) // @bug
  const hit = query !== '' && person.name.includes(query)
  return (
    <li className={hit ? 'hit' : ''}>
      {person.name} <small>{person.email}</small>
    </li>
  )
}

const MemoRow = memo(function MemoRow({ person, hit }: { person: (typeof PEOPLE)[number]; hit: boolean }) {
  return (
    <li className={hit ? 'hit' : ''}>
      {person.name} <small>{person.email}</small>
    </li>
  )
})

function FixedList({ query }: { query: string }) {
  // Typing updates only the input; the list follows at low priority, and only
  // rows whose match state changed re-render.
  const deferred = useDeferredValue(query)
  return useMemo(
    () => (
      <>
        {PEOPLE.map((p) => (
          <MemoRow key={p.id} person={p} hit={deferred !== '' && p.name.includes(deferred)} />
        ))}
      </>
    ),
    [deferred],
  )
}

/** Bug: every row reads the query from context, so each keystroke re-renders all 10,000. */
export function Search() {
  const [query, setQuery] = useState('')
  return (
    <QueryContext.Provider value={query}>
      <main>
        <input placeholder="Search people" value={query} onChange={(e) => setQuery(e.target.value)} />
        <ul className="rows">
          {FIXED ? <FixedList query={query} /> : PEOPLE.map((p) => <Row key={p.id} person={p} />)}
        </ul>
      </main>
    </QueryContext.Provider>
  )
}
