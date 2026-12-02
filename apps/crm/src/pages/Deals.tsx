import { GripVertical, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Avatar, PageHeader } from '../components/ui'
import { type Deal, deals as initialDeals, money, STAGES, type Stage } from '../lib/data'
import { useToast } from '../lib/state'

/**
 * Kanban with native drag and drop. Finding the drop position is done the
 * common naive way: for every card in the column, reset its transform (a
 * write) and then read its position (a read). That alternation forces a
 * synchronous layout per card on every dragover event.
 */
function dropIndex(column: HTMLElement, y: number): number {
  const cards = [...column.querySelectorAll<HTMLElement>('.deal-card:not(.dragging)')]
  let index = cards.length
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i]!
    card.style.transform = '' // write
    const rect = card.getBoundingClientRect() // read: forces layout
    if (y < rect.top + rect.height / 2) {
      index = Math.min(index, i)
      card.style.transform = 'translateY(6px)'
    }
  }
  return index
}

export function Deals() {
  const [deals, setDeals] = useState<Deal[]>(initialDeals)
  const [dragId, setDragId] = useState<number | null>(null)
  const [over, setOver] = useState<{ stage: Stage; index: number } | null>(null)
  const columns = useRef<Partial<Record<Stage, HTMLElement | null>>>({})
  const toast = useToast()

  const clearShifts = () =>
    document.querySelectorAll<HTMLElement>('.deal-card').forEach((c) => (c.style.transform = ''))

  const drop = (stage: Stage) => {
    if (dragId == null) return
    const moving = deals.find((d) => d.id === dragId)!
    const rest = deals.filter((d) => d.id !== dragId)
    const inStage = rest.filter((d) => d.stage === stage)
    const before = inStage[over?.index ?? inStage.length]
    const updated = { ...moving, stage }
    const at = before ? rest.indexOf(before) : rest.length
    setDeals([...rest.slice(0, at), updated, ...rest.slice(at)])
    if (moving.stage !== stage) toast(`${moving.company} moved to ${stage}`)
    setDragId(null)
    setOver(null)
    clearShifts()
  }

  return (
    <div className="page wide">
      <PageHeader
        title="Deals"
        description={`${money(deals.filter((d) => d.stage !== 'Won').reduce((s, d) => s + d.value, 0))} open across ${deals.length} deals`}
        actions={
          <button className="btn primary" onClick={() => toast('New deal form coming soon')}>
            <Plus size={15} /> New deal
          </button>
        }
      />
      <div className="board">
        {STAGES.map((stage) => {
          const items = deals.filter((d) => d.stage === stage)
          return (
            <section
              key={stage}
              className={`column${over?.stage === stage ? ' over' : ''}`}
              ref={(el) => {
                columns.current[stage] = el
              }}
              onDragOver={(e) => {
                e.preventDefault()
                const el = columns.current[stage]
                if (el) setOver({ stage, index: dropIndex(el, e.clientY) })
              }}
              onDragLeave={(e) => {
                if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) clearShifts()
              }}
              onDrop={() => drop(stage)}
            >
              <header>
                <strong>{stage}</strong>
                <span className="muted">
                  {items.length} · {money(items.reduce((s, d) => s + d.value, 0))}
                </span>
              </header>
              <div className="cards">
                {items.map((d) => (
                  <article
                    key={d.id}
                    className={`deal-card${dragId === d.id ? ' dragging' : ''}`}
                    draggable
                    onDragStart={() => setDragId(d.id)}
                    onDragEnd={() => {
                      setDragId(null)
                      setOver(null)
                      clearShifts()
                    }}
                  >
                    <GripVertical size={14} className="grip" />
                    <div>
                      <strong>{d.company}</strong>
                      <span className="muted">{d.title}</span>
                      <footer>
                        <span className="num">{money(d.value)}</span>
                        <span className="muted">{d.probability}%</span>
                        <Avatar name={d.owner} size={20} />
                      </footer>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
