import { ArrowDown, ArrowUp, Download, Plus, Search, Tag, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Avatar, Badge, PageHeader } from '../components/ui'
import { type Contact, type ContactStatus, contacts, money, relativeDate } from '../lib/data'
import { useToast } from '../lib/state'

type SortKey = 'name' | 'company' | 'value' | 'lastContacted'

/** Accent- and case-insensitive matching, recomputed for every row on every keystroke. */
function normalise(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split('')
    .filter((c) => /[a-z0-9@. ]/.test(c))
    .join('')
}

function matches(c: Contact, q: string) {
  if (!q) return true
  const needle = normalise(q)
  return [c.name, c.company, c.email, c.city, c.title, ...c.tags].some((field) => normalise(field).includes(needle))
}

const STATUS_TONE: Record<ContactStatus, 'green' | 'blue' | 'neutral'> = {
  Customer: 'green',
  Lead: 'blue',
  Churned: 'neutral',
}

function Row({
  c,
  selected,
  onToggle,
  onOpen,
}: {
  c: Contact
  selected: boolean
  onToggle: (id: number) => void
  onOpen: (id: number) => void
}) {
  return (
    <tr className={selected ? 'selected' : ''} onClick={() => onOpen(c.id)}>
      <td onClick={(e) => e.stopPropagation()}>
        <input type="checkbox" checked={selected} onChange={() => onToggle(c.id)} aria-label={`Select ${c.name}`} />
      </td>
      <td>
        <div className="person">
          <Avatar name={c.name} size={28} />
          <div>
            <strong>{c.name}</strong>
            <span className="muted">{c.email}</span>
          </div>
        </div>
      </td>
      <td>
        {c.company}
        <span className="muted block">{c.title}</span>
      </td>
      <td>
        <Badge tone={STATUS_TONE[c.status]}>{c.status}</Badge>
      </td>
      <td className="tags">
        {c.tags.map((t) => (
          <span key={t} className="tag">
            {t}
          </span>
        ))}
      </td>
      <td className="num">{money(c.value)}</td>
      <td className="muted">{relativeDate(c.lastContacted)}</td>
    </tr>
  )
}

export function Contacts() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'all' | ContactStatus>('all')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'lastContacted', dir: -1 })
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const navigate = useNavigate()
  const toast = useToast()

  // Filter + sort the full list on every render (no useMemo, no virtualisation).
  const rows = contacts
    .filter((c) => (status === 'all' || c.status === status) && matches(c, query))
    .sort((a, b) => {
      const av = a[sort.key]
      const bv = b[sort.key]
      return (typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number)) * sort.dir
    })

  const toggle = (id: number) =>
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const header = (key: SortKey, label: string) => (
    <th>
      <button
        className="th-sort"
        onClick={() => setSort((s) => ({ key, dir: s.key === key ? (-s.dir as 1 | -1) : 1 }))}
      >
        {label}
        {sort.key === key && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
      </button>
    </th>
  )

  return (
    <div className="page">
      <PageHeader
        title="Contacts"
        description={`${contacts.length.toLocaleString()} people across ${new Set(contacts.map((c) => c.company)).size} companies`}
        actions={
          <>
            <button className="btn secondary" onClick={() => toast('Export started. We’ll email you the CSV.')}>
              <Download size={15} /> Export
            </button>
            <button className="btn primary" onClick={() => toast('New contact form coming soon')}>
              <Plus size={15} /> New contact
            </button>
          </>
        }
      />

      <div className="toolbar">
        <label className="search">
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, company, email, tag…"
          />
        </label>
        <div className="segmented">
          {(['all', 'Lead', 'Customer', 'Churned'] as const).map((s) => (
            <button key={s} className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>
              {s === 'all' ? 'All' : s}
            </button>
          ))}
        </div>
        <span className="muted">{rows.length.toLocaleString()} results</span>
      </div>

      {selected.size > 0 && (
        <div className="bulk">
          <strong>{selected.size} selected</strong>
          <button className="btn secondary small" onClick={() => toast(`Tagged ${selected.size} contacts`)}>
            <Tag size={14} /> Tag
          </button>
          <button className="btn secondary small danger" onClick={() => setSelected(new Set())}>
            <Trash2 size={14} /> Clear selection
          </button>
        </div>
      )}

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th style={{ width: 36 }} />
              {header('name', 'Name')}
              {header('company', 'Company')}
              <th>Status</th>
              <th>Tags</th>
              {header('value', 'Value')}
              {header('lastContacted', 'Last contact')}
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <Row
                key={c.id}
                c={c}
                selected={selected.has(c.id)}
                onToggle={toggle}
                onOpen={(id) => navigate(`/contacts/${id}`)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
