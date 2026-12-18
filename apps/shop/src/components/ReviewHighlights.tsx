import type { Review } from '../lib/data'
import { Stars } from './ui'

export function ReviewHighlights({ reviews }: { reviews: Review[] }) {
  const best = [...reviews].sort((a, b) => b.rating - a.rating).slice(0, 3)
  // @bug (inserted element)
  return (
    <div className="review-highlights">
      <span className="eyebrow">What people say</span>
      {best.map((review) => (
        <blockquote key={review.id}>
          <Stars rating={review.rating} />
          <p>“{review.body}”</p>
          <cite>{review.author}</cite>
        </blockquote>
      ))}
    </div>
  )
}
