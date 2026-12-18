import { Check } from 'lucide-react'
import { Link } from 'react-router'
import { useCart } from '../lib/cart'
import { imageURL, type Product } from '../lib/data'
import { Price, Stars } from './ui'

export function ProductCard({ product }: { product: Product }) {
  const { addItem, quantityOf } = useCart() // @bug
  const inCart = quantityOf(product.id)
  const isSoldOut = product.stock === 0

  return (
    <article className="product-card">
      <Link to={`/product/${product.id}`} className="product-image">
        <img src={imageURL(product.image)} alt={product.name} loading="lazy" /> {/* @bug */}
        {product.compareAt && <span className="tag sale">Sale</span>}
      </Link>
      <div className="product-body">
        <span className="brand-name">{product.brand}</span>
        <Link to={`/product/${product.id}`} className="product-name">
          {product.name}
        </Link>
        <Stars rating={product.rating} count={product.reviewCount} />
        <p className="product-blurb">{product.description}</p>
        <div className="product-foot">
          <Price price={product.price} compareAt={product.compareAt} />
          <button className="button small" disabled={isSoldOut} onClick={() => addItem(product.id)}>
            {isSoldOut && 'Sold out'}
            {!isSoldOut && inCart > 0 && (
              <>
                <Check size={13} /> In cart ({inCart})
              </>
            )}
            {!isSoldOut && inCart === 0 && 'Add to cart'}
          </button>
        </div>
      </div>
    </article>
  )
}
