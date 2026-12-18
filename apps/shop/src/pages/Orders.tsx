import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PageTitle } from '../components/ui'
import { imageURL, productById } from '../lib/data'
import { formatDate, formatPrice } from '../lib/format'
import { useOrders } from '../lib/orders'

export function Orders() {
  const { orders } = useOrders()
  const [openId, setOpenId] = useState<string | null>(orders[0]?.id ?? null)

  return (
    <div className="orders">
      <PageTitle title="Your orders">
        <span className="muted">{orders.length} orders</span>
      </PageTitle>
      <ul className="order-list">
        {orders.map((order) => {
          const isOpen = order.id === openId
          return (
            <li key={order.id} className="order">
              <button className="order-head" onClick={() => setOpenId(isOpen ? null : order.id)}>
                <strong>{order.id}</strong>
                <span className="muted">{formatDate(order.placedAt)}</span>
                <span className={`status ${order.status.toLowerCase()}`}>{order.status}</span>
                <strong className="num">{formatPrice(order.total)}</strong>
                <ChevronDown size={16} style={{ transform: isOpen ? 'rotate(180deg)' : undefined }} />
              </button>
              {isOpen && (
                <ul className="order-lines">
                  {order.lines.map((line) => {
                    const product = productById(line.productId)!
                    return (
                      <li key={line.productId}>
                        <img src={imageURL(product.image)} alt="" width={48} height={48} /> {/* @bug */}
                        <Link to={`/product/${product.id}`}>{product.name}</Link>
                        <span className="muted">× {line.quantity}</span>
                        <span className="num">{formatPrice(line.price * line.quantity)}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
