import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { ProductGrid } from '../components/ProductGrid'
import { PageTitle } from '../components/ui'
import { applyFilters, type Filters, NO_FILTERS, type SortKey, sortProducts } from '../lib/catalog'
import { CATEGORIES, type Category, products } from '../lib/data'

const PAGE_SIZE = 120

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'recommended', label: 'Recommended' },
  { key: 'price-asc', label: 'Price: low to high' },
  { key: 'price-desc', label: 'Price: high to low' },
  { key: 'rating', label: 'Top rated' },
  { key: 'newest', label: 'Newest' },
]

export function Catalogue() {
  const [params] = useSearchParams()
  const [filters, setFilters] = useState<Filters>(() => ({
    ...NO_FILTERS,
    query: params.get('q') ?? '',
    categories: params.get('category') ? [params.get('category') as Category] : [],
  }))
  const [sort, setSort] = useState<SortKey>('recommended')
  const [visible, setVisible] = useState(PAGE_SIZE)

  const results = sortProducts(applyFilters(products, filters), sort) // @bug
  const change = (patch: Partial<Filters>) => {
    setFilters({ ...filters, ...patch })
    setVisible(PAGE_SIZE)
  }
  const toggleCategory = (category: Category) =>
    change({
      categories: filters.categories.includes(category)
        ? filters.categories.filter((c) => c !== category)
        : [...filters.categories, category],
    })

  return (
    <div className="catalogue">
      <PageTitle title={filters.categories.length === 1 ? filters.categories[0]! : 'All gear'}>
        <span className="muted">{results.length.toLocaleString()} products</span>
      </PageTitle>

      <div className="catalogue-body">
        <aside className="filters">
          <h3>
            <SlidersHorizontal size={14} /> Filters
          </h3>
          <fieldset>
            <legend>Category</legend>
            {CATEGORIES.map((category) => (
              <label key={category} className="check">
                <input
                  type="checkbox"
                  checked={filters.categories.includes(category)}
                  onChange={() => toggleCategory(category)}
                />
                {category}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Max price: ${filters.maxPrice}</legend>
            <input
              type="range"
              min={20}
              max={500}
              step={10}
              value={filters.maxPrice}
              onChange={(event) => change({ maxPrice: Number(event.target.value) })}
            />
          </fieldset>
          <fieldset>
            <legend>Rating</legend>
            {[0, 4, 4.5].map((rating) => (
              <label key={rating} className="check">
                <input
                  type="radio"
                  name="rating"
                  checked={filters.minRating === rating}
                  onChange={() => change({ minRating: rating })}
                />
                {rating === 0 ? 'Any' : `${rating}★ and up`}
              </label>
            ))}
          </fieldset>
          <label className="check">
            <input
              type="checkbox"
              checked={filters.inStockOnly}
              onChange={(event) => change({ inStockOnly: event.target.checked })}
            />
            In stock only
          </label>
          <button className="link-button" onClick={() => change(NO_FILTERS)}>
            Clear all
          </button>
        </aside>

        <div className="results">
          <div className="toolbar">
            <input
              className="search"
              type="search"
              placeholder="Search 6,000 products"
              value={filters.query}
              onChange={(event) => change({ query: event.target.value })}
            />
            <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
              {SORTS.map(({ key, label }) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          {results.length === 0 ? (
            <p className="empty">No gear matches those filters.</p>
          ) : (
            <ProductGrid products={results.slice(0, visible)} />
          )}
          {visible < results.length && (
            <button className="button load-more" onClick={() => setVisible(visible + PAGE_SIZE)}>
              Show more
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
