import { type Product, productById, products, reviewsFor } from './data'

const words = (text: string) => new Set(text.normalize('NFKD').toLowerCase().split(/\W+/))
const copyOf = (product: Product) =>
  `${product.name} ${product.description} ${reviewsFor(product)
    .map((review) => review.body)
    .join(' ')}`

/** How alike two products are, by the words their copy and their reviews share. */
function affinity(candidate: Product, owned: Product) {
  const candidateWords = words(copyOf(candidate))
  const ownedWords = words(copyOf(owned)) // @bug
  let shared = 0
  for (const word of ownedWords) if (candidateWords.has(word)) shared++
  return shared + (candidate.category === owned.category ? 3 : 0) + (candidate.brand === owned.brand ? 1 : 0)
}

/** "Goes well with": the products closest to everything already in the basket. */
export function goesWellWith(productIds: number[], limit = 4): Product[] {
  const basket = productIds.map(productById).filter((p): p is Product => !!p)
  if (basket.length === 0) return []
  return products
    .filter((p) => !productIds.includes(p.id) && p.stock > 0)
    .map((p) => ({ product: p, score: basket.reduce((sum, owned) => sum + affinity(p, owned), 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.product)
}
