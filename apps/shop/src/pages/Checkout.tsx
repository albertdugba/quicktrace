import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { PageTitle } from '../components/ui'
import { useCart } from '../lib/cart'
import { productById } from '../lib/data'
import { formatPrice } from '../lib/format'
import { useOrders } from '../lib/orders'

const COUNTRIES = ['United Kingdom', 'Norway', 'Sweden', 'Germany', 'Ghana', 'United States', 'Canada']

function Field({ label, name, ...input }: { label: string; name: string } & React.ComponentProps<'input'>) {
  return (
    <label className="field">
      <span>{label}</span>
      <input name={name} required {...input} />
    </label>
  )
}

export function Checkout() {
  const { lines, totals, clear } = useCart()
  const { placeOrder } = useOrders()
  const navigate = useNavigate()
  const [isPlacing, setPlacing] = useState(false)

  if (lines.length === 0 && !isPlacing) {
    return (
      <p className="empty">
        Nothing to check out. <Link to="/shop">Back to the shop</Link>
      </p>
    )
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setPlacing(true)
    await fetch('/api/orders', { method: 'POST' })
    placeOrder({
      id: `FH-${204_812 + Math.floor(Math.random() * 1000)}`,
      placedAt: Date.now(),
      status: 'Processing',
      lines: lines.map((line) => ({ ...line, price: productById(line.productId)!.price })),
      shipping: totals.shipping,
      total: totals.total,
    })
    clear()
    navigate('/orders')
  }

  return (
    <div className="checkout">
      <PageTitle title="Checkout" />
      <form className="checkout-form" onSubmit={submit}>
        <section>
          <h3>Contact</h3>
          <Field label="Email" name="email" type="email" autoComplete="email" />
        </section>
        <section>
          <h3>Shipping address</h3>
          <div className="field-row">
            <Field label="First name" name="given-name" autoComplete="given-name" />
            <Field label="Last name" name="family-name" autoComplete="family-name" />
          </div>
          <Field label="Address" name="address" autoComplete="street-address" />
          <div className="field-row">
            <Field label="City" name="city" autoComplete="address-level2" />
            <Field label="Postcode" name="postcode" autoComplete="postal-code" />
          </div>
          <label className="field">
            <span>Country</span>
            <select name="country" defaultValue="United Kingdom">
              {COUNTRIES.map((country) => (
                <option key={country}>{country}</option>
              ))}
            </select>
          </label>
        </section>
        <section>
          <h3>Payment</h3>
          <p className="muted">This is a demo store: no card is charged and nothing is sent anywhere.</p>
          <Field label="Name on card" name="cc-name" autoComplete="off" />
        </section>
        <aside className="summary">
          <h3>{totals.items} items</h3>
          <dl>
            <dt>Subtotal</dt>
            <dd>{formatPrice(totals.subtotal)}</dd>
            <dt>Shipping</dt>
            <dd>{totals.shipping === 0 ? 'Free' : formatPrice(totals.shipping)}</dd>
            <dt className="total">Total</dt>
            <dd className="total">{formatPrice(totals.total)}</dd>
          </dl>
          <button className="button primary block" disabled={isPlacing}>
            {isPlacing ? 'Placing order…' : `Pay ${formatPrice(totals.total)}`}
          </button>
        </aside>
      </form>
    </div>
  )
}
