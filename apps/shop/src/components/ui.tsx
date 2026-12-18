import { Star } from 'lucide-react'
import { formatPrice } from '../lib/format'

export function Stars({ rating, count }: { rating: number; count?: number }) {
  return (
    <span className="stars" aria-label={`${rating} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} size={13} className={i < Math.round(rating) ? 'on' : ''} strokeWidth={1.6} />
      ))}
      {count !== undefined && <span className="muted">({count})</span>}
    </span>
  )
}

export function Price({ price, compareAt }: { price: number; compareAt: number | null }) {
  return (
    <span className="price">
      <strong>{formatPrice(price)}</strong>
      {compareAt && <s className="muted">{formatPrice(compareAt)}</s>}
    </span>
  )
}

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="page-title">
      <h1>{title}</h1>
      {children}
    </div>
  )
}
