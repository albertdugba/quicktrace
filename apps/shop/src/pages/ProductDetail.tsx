import { Minus, Plus, ShieldCheck, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Gallery } from '../components/Gallery'
import { ProductGrid } from '../components/ProductGrid'
import { ReviewHighlights } from '../components/ReviewHighlights'
import { Price, Stars } from '../components/ui'
import { useCart } from '../lib/cart'
import { productById, products, type Review, reviewsFor } from '../lib/data'
import { formatDate } from '../lib/format'

export function ProductDetail() {
  const { id } = useParams()
  const product = productById(Number(id))
  const { addItem } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [reviews, setReviews] = useState<Review[] | null>(null)

  useEffect(() => {
    if (!product) return
    setReviews(null)
    fetch(`/api/reviews/${product.id}`)
      .then((response) => response.json())
      .then(() => setReviews(reviewsFor(product)))
  }, [product])

  if (!product) {
    return (
      <p className="empty">
        That product is gone. <Link to="/shop">Back to the shop</Link>
      </p>
    )
  }

  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)

  return (
    <div className="product-detail">
      <nav className="crumbs">
        <Link to="/shop">Shop</Link> / <Link to={`/shop?category=${product.category}`}>{product.category}</Link>
      </nav>
      <div className="detail-top">
        <Gallery images={product.gallery} alt={product.name} />
        <div className="detail-info">
          <span className="brand-name">{product.brand}</span>
          <h1>{product.name}</h1>
          <Stars rating={product.rating} count={product.reviewCount} />
          {reviews && <ReviewHighlights reviews={reviews} />} {/* @bug */}
          <Price price={product.price} compareAt={product.compareAt} />
          <p>{product.description}</p>
          <p className="muted">Colour: {product.colour}</p>
          <div className="buy-row">
            <div className="stepper">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="One fewer">
                <Minus size={14} />
              </button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity(quantity + 1)} aria-label="One more">
                <Plus size={14} />
              </button>
            </div>
            <button
              className="button primary"
              disabled={product.stock === 0}
              onClick={() => addItem(product.id, quantity)}
            >
              {product.stock === 0 ? 'Sold out' : 'Add to cart'}
            </button>
          </div>
          <ul className="perks">
            <li>
              <Truck size={15} /> Free shipping over $75, delivered in 2–4 days
            </li>
            <li>
              <ShieldCheck size={15} /> Lifetime repairs on everything we sell
            </li>
          </ul>
        </div>
      </div>

      <section className="reviews">
        <h2>Reviews</h2>
        {!reviews && <p className="muted">Loading reviews…</p>}
        {reviews?.map((review) => (
          <article key={review.id} className="review">
            <Stars rating={review.rating} />
            <strong>{review.title}</strong>
            <p>{review.body}</p>
            <span className="muted">
              {review.author} · {formatDate(review.at)}
            </span>
          </article>
        ))}
      </section>

      <section>
        <div className="section-head">
          <h2>More {product.category.toLowerCase()}</h2>
        </div>
        <ProductGrid products={related} />
      </section>
    </div>
  )
}
