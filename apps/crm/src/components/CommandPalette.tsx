import { ArrowRight, FileText, KanbanSquare, User } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { contacts, deals, money } from '../lib/data'
import { useApp } from '../lib/state'

interface Result {
  kind: 'page' | 'contact' | 'deal'
  label: string
  hint: string
  to: string
  score: number
}

function resultIcon(kind: Result['kind']) {
  if (kind === 'contact') return User
  if (kind === 'deal') return KanbanSquare
  return FileText
}

const PAGES = [
  ['Dashboard', '/'],
  ['Contacts', '/contacts'],
  ['Deals', '/deals'],
  ['Inbox', '/inbox'],
  ['Reports', '/reports'],
  ['Settings', '/settings'],
] as const

/**
 * Fuzzy match the way it's often written: build a regex per query character,
 * test every entity on every keystroke, no debounce, no index.
 */
function fuzzy(text: string, query: string): number {
  if (!query) return 0
  const pattern = new RegExp(
    query
      .split('')
      .map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('.*?'),
    'i',
  )
  const m = pattern.exec(text)
  if (!m) return -1
  return 100 - m.index - (m[0].length - query.length) * 2
}

function search(query: string): Result[] {
  const results: Result[] = []
  for (const [label, to] of PAGES) {
    const score = fuzzy(label, query)
    if (score >= 0) results.push({ kind: 'page', label, hint: 'Page', to, score: score + 50 })
  }
  for (const c of contacts) {
    const score = Math.max(fuzzy(c.name, query), fuzzy(c.company, query) - 10, fuzzy(c.email, query) - 20)
    if (score >= 0)
      results.push({
        kind: 'contact',
        label: c.name,
        hint: `${c.title} · ${c.company}`,
        to: `/contacts/${c.id}`,
        score,
      })
  }
  for (const d of deals) {
    const score = fuzzy(`${d.company} ${d.title}`, query)
    if (score >= 0)
      results.push({
        kind: 'deal',
        label: `${d.company}: ${d.title}`,
        hint: `${d.stage} · ${money(d.value)}`,
        to: '/deals',
        score,
      })
  }
  return results.sort((a, b) => b.score - a.score).slice(0, 40)
}

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen } = useApp()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (paletteOpen) {
      setQuery('')
      setActive(0)
      setTimeout(() => input.current?.focus(), 0)
    }
  }, [paletteOpen])

  if (!paletteOpen) return null
  const results = query
    ? search(query)
    : PAGES.map(([label, to]) => ({ kind: 'page' as const, label, hint: 'Page', to, score: 0 }))

  const go = (r: Result) => {
    setPaletteOpen(false)
    navigate(r.to)
  }

  return (
    <div className="palette-backdrop" onMouseDown={() => setPaletteOpen(false)}>
      <div className="palette" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Command palette">
        <input
          ref={input}
          value={query}
          placeholder="Search contacts, deals, pages…"
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setPaletteOpen(false)
            if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, results.length - 1))
            if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0))
            if (e.key === 'Enter' && results[active]) go(results[active])
          }}
        />
        <ul>
          {results.map((r, i) => {
            const Icon = resultIcon(r.kind)
            return (
              <li key={r.to + r.label}>
                <button
                  className={i === active ? 'active' : ''}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(r)}
                >
                  <Icon size={15} strokeWidth={1.8} />
                  <span className="label">{r.label}</span>
                  <span className="hint">{r.hint}</span>
                  {i === active && <ArrowRight size={14} />}
                </button>
              </li>
            )
          })}
          {results.length === 0 && <li className="empty">No results for “{query}”</li>}
        </ul>
      </div>
    </div>
  )
}
