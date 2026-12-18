import { Minus, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { PageTitle } from '../components/ui'
import { FREE_SHIPPING_OVER, useCart } from '../lib/cart'
import { imageURL, productById } from '../lib/data'
import { formatPrice } from '../lib/format'

export function Cart() {
  const { lines, totals, setQuantity, removeItem } = useCart()

  if (lines.length === 0) {
    return (
      <div className="cart">
        <PageTitle title="Your cart" />
        <p className="empty">
          Your cart is empty. <Link to="/shop">Find something for the weekend</Link>
        </p>
      </div>
    )
  }

  return (
    <div className="cart">
      <PageTitle title="Your cart">
        <span className="muted">{totals.items} items</span>
      </PageTitle>
      <div className="cart-body">
        <ul className="cart-lines">
          {lines.map((line) => {
            const product = productById(line.productId)!
            return (
              <li key={line.productId} className="cart-line">
                <img src={imageURL(product.image)} alt="" width={96} height={96} /> {/* @bug */}
                <div>
                  <Link to={`/product/${product.id}`}>{product.name}</Link>
                  <span className="muted block">
                    {product.brand} · {product.colour}
                  </span>
                </div>
                <div className="stepper">
                  <button onClick={() => setQuantity(product.id, line.quantity - 1)} aria-label="One fewer">
                    <Minus size={14} />
                  </button>
                  <span>{line.quantity}</span>
                  <button onClick={() => setQuantity(product.id, line.quantity + 1)} aria-label="One more">
                    <Plus size={14} />
                  </button>
                </div>
                <strong className="num">{formatPrice(product.price * line.quantity)}</strong>
                <button className="icon-btn" onClick={() => removeItem(product.id)} aria-label="Remove">
                  <Trash2 size={15} />
                </button>
              </li>
            )
          })}
        </ul>
        <aside className="summary">
          <h3>Order summary</h3>
          <dl>
            <dt>Subtotal</dt>
            <dd>{formatPrice(totals.subtotal)}</dd>
            {totals.savings > 0 && (
              <>
                <dt>You save</dt>
                <dd className="savings">−{formatPrice(totals.savings)}</dd>
              </>
            )}
            <dt>Shipping</dt>
            <dd>{totals.shipping === 0 ? 'Free' : formatPrice(totals.shipping)}</dd>
            <dt className="total">Total</dt>
            <dd className="total">{formatPrice(totals.total)}</dd>
          </dl>
          {totals.subtotal < FREE_SHIPPING_OVER && (
            <p className="muted">Add {formatPrice(FREE_SHIPPING_OVER - totals.subtotal)} for free shipping.</p>
          )}
          <Link to="/checkout" className="button primary block">
            Check out
          </Link>
        </aside>
      </div>
    </div>
  )
}
