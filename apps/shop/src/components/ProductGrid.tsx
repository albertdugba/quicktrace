import { useLayoutEffect, useRef } from 'react'
import type { Product } from '../lib/data'
import { ProductCard } from './ProductCard'

/** A grid of product cards whose rows line up: every card as tall as the tallest. */
export function ProductGrid({ products }: { products: Product[] }) {
  const grid = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const equalize = () => {
      const cards = [...(grid.current?.children ?? [])] as HTMLElement[]
      let tallest = 0
      for (const card of cards) {
        card.style.minHeight = ''
        tallest = Math.max(tallest, card.offsetHeight) // @bug
        card.style.minHeight = `${tallest}px`
      }
    }
    equalize()
    window.addEventListener('resize', equalize)
    return () => window.removeEventListener('resize', equalize)
  })

  return (
    <div className="product-grid" ref={grid}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}
