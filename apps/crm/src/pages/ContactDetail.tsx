import { ArrowLeft, Building2, Mail, MapPin, Phone } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Avatar, Badge, Card, Skeleton } from '../components/ui'
import { activity, contacts, deals, messages, money, relativeDate } from '../lib/data'

/**
 * The well-built page: data "loads" behind a skeleton of the same size (no
 * layout shift), derived lists are memoised, and the notes preview is cheap.
 */
export function ContactDetail() {
  const { id } = useParams()
  const contact = contacts.find((c) => c.id === Number(id))
  const [loaded, setLoaded] = useState(false)
  const [tab, setTab] = useState<'overview' | 'activity' | 'notes'>('overview')
  const [notes, setNotes] = useState(
    'Met at **SaaStr**. Interested in the *Scale* plan.\n\n- Needs SSO\n- Budget approved for Q1',
  )

  useEffect(() => {
    setLoaded(false)
    const t = setTimeout(() => setLoaded(true), 500)
    return () => clearTimeout(t)
  }, [id])

  const related = useMemo(() => deals.filter((d) => d.contactId === contact?.id), [contact?.id])
  const thread = useMemo(() => messages.filter((m) => m.contactId === contact?.id).slice(0, 5), [contact?.id])

  if (!contact) {
    return (
      <div className="page">
        <p>
          Contact not found. <Link to="/contacts">Back to contacts</Link>
        </p>
      </div>
    )
  }

  return (
    <div className="page">
      <Link to="/contacts" className="back">
        <ArrowLeft size={15} /> Contacts
      </Link>

      <header className="profile">
        <Avatar name={contact.name} size={64} />
        <div>
          <h1>{contact.name}</h1>
          <p className="muted">
            {contact.title} at {contact.company}
          </p>
        </div>
        <Badge tone={contactTone(contact.status)}>{contact.status}</Badge>
      </header>

      <div className="tabs">
        {(['overview', 'activity', 'notes'] as const).map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {t[0]!.toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid-2">
          <Card title="Details">
            {loaded ? (
              <dl className="details">
                <dt>
                  <Mail size={14} /> Email
                </dt>
                <dd>{contact.email}</dd>
                <dt>
                  <Phone size={14} /> Phone
                </dt>
                <dd>+44 20 7946 {String(contact.id).padStart(4, '0')}</dd>
                <dt>
                  <Building2 size={14} /> Company
                </dt>
                <dd>{contact.company}</dd>
                <dt>
                  <MapPin size={14} /> City
                </dt>
                <dd>{contact.city}</dd>
              </dl>
            ) : (
              <div className="details-skeleton">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} height={20} />
                ))}
              </div>
            )}
          </Card>
          <Card title="Deals">
            {related.length === 0 && <p className="muted">No deals yet.</p>}
            {related.map((d) => (
              <div key={d.id} className="mini-deal">
                <span>{d.title}</span>
                <Badge tone="blue">{d.stage}</Badge>
                <strong className="num">{money(d.value)}</strong>
              </div>
            ))}
            <p className="muted" style={{ marginTop: 12 }}>
              Lifetime value <strong>{money(contact.value)}</strong>
            </p>
          </Card>
          <Card title="Recent emails" className="span-2">
            {thread.length === 0 && <p className="muted">No emails.</p>}
            {thread.map((m) => (
              <div key={m.id} className="mini-mail">
                <strong>{m.subject}</strong>
                <span className="muted">{m.preview}</span>
                <span className="muted">{relativeDate(m.date)}</span>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'activity' && (
        <Card title="Timeline">
          <ul className="feed">
            {activity.slice(0, 12).map((a) => (
              <li key={a.id}>
                <span className="feed-icon" />
                <div>
                  <p>{a.text}</p>
                  <span className="muted">
                    {a.who} · {relativeDate(a.at)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {tab === 'notes' && (
        <div className="grid-2">
          <Card title="Notes">
            <textarea className="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={10} />
          </Card>
          <Card title="Preview">
            <div className="markdown" dangerouslySetInnerHTML={{ __html: markdown(notes) }} />
          </Card>
        </div>
      )}
    </div>
  )
}

function contactTone(status: (typeof contacts)[number]['status']) {
  if (status === 'Customer') return 'green'
  if (status === 'Lead') return 'blue'
  return 'neutral'
}

function markdown(src: string) {
  const esc = src.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  return esc
    .split(/\n{2,}/)
    .map((block) =>
      block.startsWith('- ')
        ? `<ul>${block
            .split('\n')
            .map((l) => `<li>${l.slice(2)}</li>`)
            .join('')}</ul>`
        : `<p>${block}</p>`,
    )
    .join('')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
}
