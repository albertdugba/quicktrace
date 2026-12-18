import type { Category, Product } from './data'

export type SortKey = 'recommended' | 'price-asc' | 'price-desc' | 'rating' | 'newest'

export interface Filters {
  query: string
  categories: Category[]
  maxPrice: number
  minRating: number
  inStockOnly: boolean
}

export const NO_FILTERS: Filters = { query: '', categories: [], maxPrice: 500, minRating: 0, inStockOnly: false }

const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Accent- and case-insensitive, so "heritage" finds "Héritage Outdoor". */
export function matchesQuery(product: Product, query: string) {
  if (!query) return true
  const haystack = fold(`${product.name} ${product.brand} ${product.description} ${product.tags.join(' ')}`)
  return fold(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word))
}

export function applyFilters(list: Product[], filters: Filters) {
  return list.filter(
    (p) =>
      (filters.categories.length === 0 || filters.categories.includes(p.category)) &&
      p.price <= filters.maxPrice &&
      p.rating >= filters.minRating &&
      (!filters.inStockOnly || p.stock > 0) &&
      matchesQuery(p, filters.query),
  )
}

// Merchandising pushes these harder while the winter campaign runs.
const SEASONAL_KEYWORDS = ['waterproof', 'insulated', 'down', 'fleece', 'parka', 'quilt', 'lantern']

/** Merchandising score: rating weighted by review volume, boosted for new, discounted and seasonal items. */
export function recommendedScore(product: Product) {
  const confidence = Math.log10(product.reviewCount + 10)
  const ageDays = (Date.now() - product.addedAt) / 86_400_000
  const freshness = Math.max(0, 1 - ageDays / 120)
  const discount = product.compareAt ? (product.compareAt - product.price) / product.compareAt : 0
  const brandBoost = fold(product.brand).startsWith('fieldhouse') ? 0.4 : 0
  const copy = fold(`${product.name} ${product.tags.join(' ')}`)
  const seasonal = SEASONAL_KEYWORDS.filter((keyword) => copy.includes(keyword)).length * 0.3
  return product.rating * confidence + freshness + discount * 2 + brandBoost + seasonal
}

const COMPARATORS: Record<SortKey, (a: Product, b: Product) => number> = {
  recommended: (a, b) => recommendedScore(b) - recommendedScore(a) || a.name.localeCompare(b.name), // @bug
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
  newest: (a, b) => b.addedAt - a.addedAt,
}

export function sortProducts(list: Product[], sort: SortKey) {
  return [...list].sort(COMPARATORS[sort])
}
