import { Archive, Reply, Star } from 'lucide-react'
import { useState } from 'react'
import { Avatar, PageHeader } from '../components/ui'
import { messages, relativeDate } from '../lib/data'
import { useApp, useToast } from '../lib/state'

/**
 * "Sanitise" and linkify a message body the slow way: character by character,
 * rebuilding strings, re-scanning for links on every paragraph, and running a
 * few passes for good measure. Runs synchronously when a message is opened.
 */
function renderBody(body: string): string {
  let html = ''
  for (let pass = 0; pass < 40; pass++) {
    html = ''
    for (const ch of body) {
      html += escapeCharacter(ch)
    }
  }
  return html
    .split('\n\n')
    .map((p) => `<p>${p.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noreferrer">$1</a>')}</p>`)
    .join('')
}

export function Inbox() {
  const { markMessageRead } = useApp()
  const [openId, setOpenId] = useState<number | null>(messages[0]?.id ?? null)
  const [readIds, setReadIds] = useState<Set<number>>(new Set())
  const [filter, setFilter] = useState<'all' | 'unread' | 'starred'>('all')
  const toast = useToast()

  const list = messages.filter((message) => matchesFilter(message, filter, readIds))
  const open = messages.find((m) => m.id === openId)

  const select = (id: number) => {
    setOpenId(id)
    setReadIds((s) => new Set(s).add(id))
    markMessageRead(id) // updates the global context: the whole app re-renders
  }

  return (
    <div className="page wide inbox-page">
      <PageHeader title="Inbox" description={`${messages.length.toLocaleString()} conversations`} />
      <div className="inbox">
        <aside className="mail-list">
          <div className="segmented full">
            {(['all', 'unread', 'starred'] as const).map((f) => (
              <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
                {f[0]!.toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          {/* All 1,200 rows rendered at once. */}
          <ul>
            {list.map((m) => (
              <li key={m.id}>
                <button
                  className={`mail${m.id === openId ? ' active' : ''}${m.unread && !readIds.has(m.id) ? ' unread' : ''}`}
                  onClick={() => select(m.id)}
                >
                  <Avatar name={m.from} size={32} />
                  <div>
                    <header>
                      <strong>{m.from}</strong>
                      <span className="muted">{relativeDate(m.date)}</span>
                    </header>
                    <span className="subject">{m.subject}</span>
                    <span className="muted preview">{m.preview}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <article className="reader">
          {open ? (
            <>
              <header>
                <h2>{open.subject}</h2>
                <div className="reader-actions">
                  <button className="icon-btn" onClick={() => toast('Starred')} aria-label="Star">
                    <Star size={16} />
                  </button>
                  <button className="icon-btn" onClick={() => toast('Archived')} aria-label="Archive">
                    <Archive size={16} />
                  </button>
                  <button className="btn secondary small" onClick={() => toast('Reply drafted')}>
                    <Reply size={14} /> Reply
                  </button>
                </div>
              </header>
              <div className="from">
                <Avatar name={open.from} size={36} />
                <div>
                  <strong>{open.from}</strong>
                  <span className="muted">{new Date(open.date).toLocaleString('en-GB')}</span>
                </div>
              </div>
              <div className="body" dangerouslySetInnerHTML={{ __html: renderBody(open.body) }} />
            </>
          ) : (
            <p className="muted">Select a conversation</p>
          )}
        </article>
      </div>
    </div>
  )
}

function escapeCharacter(character: string): string {
  if (character === '<') return '&lt;'
  if (character === '>') return '&gt;'
  if (character === '&') return '&amp;'
  return character
}

function matchesFilter(message: (typeof messages)[number], filter: 'all' | 'unread' | 'starred', readIds: Set<number>) {
  if (filter === 'unread') return message.unread && !readIds.has(message.id)
  if (filter === 'starred') return message.starred
  return true
}
