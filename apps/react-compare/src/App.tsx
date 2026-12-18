import { useEffect, useState } from 'react'

function blockFor(ms: number) {
  const end = performance.now() + ms
  while (performance.now() < end) {
    // simulate expensive synchronous work
  }
}

function SettingsCard() {
  const [savedAt, setSavedAt] = useState<string>()
  function saveSettings() {
    blockFor(350)
    setSavedAt(new Date().toLocaleTimeString())
  }
  return (
    <article className="card">
      <h2>Slow click</h2>
      <p>The handler blocks the main thread for ~350ms.</p>
      <button onClick={saveSettings}>Save settings</button>
      <output>{savedAt ? `Saved at ${savedAt}` : ''}</output>
    </article>
  )
}

const rows = Array.from({ length: 2_000 }, (_, i) => `customer-${i}`)

function Row({ name }: { name: string }) {
  blockFor(0.05) // each row is a little expensive to render
  return <li>{name}</li>
}

/** Re-renders 2,000 unmemoised rows on every keystroke: react-scan's home turf. */
function SearchCard() {
  const [query, setQuery] = useState('')
  const shown = rows.filter((r) => r.includes(query))
  return (
    <article className="card">
      <h2>Slow typing + re-renders</h2>
      <p>Every keystroke re-renders up to 2,000 rows.</p>
      <input placeholder="Type to filter…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <ul style={{ maxHeight: 120, overflow: 'auto', fontSize: 12 }}>
        {shown.slice(0, 2000).map((r) => (
          <Row key={r} name={r} />
        ))}
      </ul>
    </article>
  )
}

function ThrashCard() {
  function resizeBoxes() {
    const boxes = document.querySelectorAll<HTMLElement>('.boxes span')
    for (const box of boxes) {
      const width = box.parentElement!.offsetWidth
      box.style.width = `${(width / 20) * (0.5 + Math.random())}px`
    }
  }
  return (
    <article className="card">
      <h2>Layout thrashing</h2>
      <p>Reads and writes layout in a loop.</p>
      <button onClick={resizeBoxes}>Resize boxes</button>
      <div className="boxes">
        {Array.from({ length: 400 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
    </article>
  )
}

function Ticker() {
  const [n, setN] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setN((x) => x + 1), 500)
    return () => clearInterval(id)
  }, [])
  return <p>Background re-render tick: {n}</p>
}

/** A tiny client-side router, so Quicktrace's per-page tracking can be exercised. */
function usePath() {
  const [path, setPath] = useState(location.pathname)
  useEffect(() => {
    const onPop = () => setPath(location.pathname)
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])
  const go = (to: string) => {
    history.pushState(null, '', to)
    setPath(to)
  }
  return [path, go] as const
}

function Nav({ path, go }: { path: string; go: (to: string) => void }) {
  const links: Array<[string, string]> = [
    ['/', 'Home'],
    ['/people/42', 'Person 42'],
    ['/people/97', 'Person 97'],
    ['/settings', 'Settings'],
  ]
  return (
    <nav style={{ display: 'flex', gap: 8, margin: '12px 0 20px' }}>
      {links.map(([to, label]) => (
        <a
          key={to}
          href={to}
          onClick={(e) => {
            e.preventDefault()
            go(to)
          }}
          style={{
            padding: '6px 12px',
            borderRadius: 8,
            color: 'inherit',
            textDecoration: 'none',
            background: path === to ? '#4f46e5' : 'transparent',
            border: '1px solid #33384a',
          }}
        >
          {label}
        </a>
      ))}
    </nav>
  )
}

/** /people/:id: a profile whose details arrive late and push the page down. */
function PersonPage({ id }: { id: string }) {
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    setLoaded(false)
    const t = setTimeout(() => setLoaded(true), 900)
    return () => clearTimeout(t)
  }, [id])
  return (
    <>
      {loaded && (
        <div className="promo" style={{ background: 'linear-gradient(90deg,#0ea5e9,#6366f1)' }}>
          Person #{id}: membership details loaded late
        </div>
      )}
      <div className="grid">
        <SearchCard />
      </div>
    </>
  )
}

export function App() {
  const [path, go] = usePath()
  const [banner, setBanner] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setBanner(true), 1500)
    return () => clearTimeout(id)
  }, [])
  const person = /^\/people\/(\w+)/.exec(path)?.[1]
  return (
    <main>
      {banner && path === '/' && <div className="promo">Spring sale: 20% off everything this week</div>}
      <header className="intro">
        <h1>react-scan vs Quicktrace</h1>
        <Ticker />
        <Nav path={path} go={go} />
      </header>
      <Page path={path} person={person} />
    </main>
  )
}

function Page({ path, person }: { path: string; person?: string }) {
  if (person) return <PersonPage id={person} />
  if (path === '/settings')
    return (
      <div className="grid">
        <SettingsCard />
        <ThrashCard />
      </div>
    )
  return (
    <div className="grid">
      <SettingsCard />
      <SearchCard />
      <ThrashCard />
    </div>
  )
}
