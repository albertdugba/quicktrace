import { X } from 'lucide-react'
import { Link } from 'react-router'
import { FREE_SHIPPING_OVER, useCart } from '../lib/cart'
import { imageURL, productById } from '../lib/data'
import { formatPrice } from '../lib/format'

export function MiniCart({ onClose }: { onClose: () => void }) {
  const { lines, totals, suggestions, addItem } = useCart()
  const toFreeShipping = FREE_SHIPPING_OVER - totals.subtotal

  return (
    <aside className="mini-cart" aria-label="Cart">
      <div className="mini-cart-head">
        <strong>Your cart ({totals.items})</strong>
        <button className="icon-btn" onClick={onClose} aria-label="Close cart">
          <X size={16} />
        </button>
      </div>
      {lines.length === 0 ? (
        <p className="muted">Nothing here yet.</p>
      ) : (
        <>
          <p className="shipping-note">
            {toFreeShipping > 0 ? `${formatPrice(toFreeShipping)} away from free shipping` : 'You get free shipping'}
          </p>
          <ul className="mini-lines">
            {lines.map((line) => {
              const product = productById(line.productId)!
              return (
                <li key={line.productId}>
                  <img src={imageURL(product.image)} alt="" width={44} height={44} /> {/* @bug */}
                  <span>
                    {product.name}
                    <span className="muted"> × {line.quantity}</span>
                  </span>
                  <strong>{formatPrice(product.price * line.quantity)}</strong>
                </li>
              )
            })}
          </ul>
          <div className="mini-total">
            <span>Subtotal</span>
            <strong>{formatPrice(totals.subtotal)}</strong>
          </div>
          <Link to="/cart" className="button primary block" onClick={onClose}>
            View cart and check out
          </Link>
        </>
      )}
      {suggestions.length > 0 && (
        <div className="suggestions">
          <span className="eyebrow">Goes well with</span>
          {suggestions.map((id) => {
            const product = productById(id)!
            return (
              <div key={id} className="suggestion">
                <Link to={`/product/${id}`} onClick={onClose}>
                  {product.name}
                </Link>
                <button className="link-button" onClick={() => addItem(id)}>
                  Add · {formatPrice(product.price)}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </aside>
  )
}
