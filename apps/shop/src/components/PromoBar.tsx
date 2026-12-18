import { Link } from 'react-router'

export function PromoBar({ text }: { text: string }) {
  // @bug (inserted element)
  return (
    <div className="promo-bar" role="note">
      <div>
        <strong>{text}</strong>
        <span>Use code WEEKEND at checkout · ends Sunday at midnight</span>
      </div>
      <Link to="/shop" className="button small">
        Shop the offer
      </Link>
    </div>
  )
}
