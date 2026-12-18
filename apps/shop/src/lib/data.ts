/**
 * Deterministic fake catalogue for Fieldhouse, a fictional outdoor-goods store
 * used to exercise Quicktrace on a realistic storefront. Seeded, so every
 * reload is identical.
 */

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(7)
const pick = <T>(list: readonly T[]): T => list[Math.floor(rand() * list.length)]!
const between = (min: number, max: number) => Math.floor(min + rand() * (max - min))

export const CATEGORIES = [
  'Packs',
  'Jackets',
  'Footwear',
  'Camp kitchen',
  'Sleeping',
  'Tents',
  'Lighting',
  'Bottles',
] as const
export type Category = (typeof CATEGORIES)[number]

const NOUNS: Record<Category, string[]> = {
  Packs: ['Daypack', 'Rucksack', 'Hip pack', 'Duffel', 'Sling'],
  Jackets: ['Rain shell', 'Down jacket', 'Fleece', 'Wind shell', 'Parka'],
  Footwear: ['Trail runner', 'Hiking boot', 'Camp slide', 'Approach shoe', 'Gaiter'],
  'Camp kitchen': ['Stove', 'Cook set', 'Mug', 'Spork', 'French press'],
  Sleeping: ['Sleeping bag', 'Quilt', 'Sleeping pad', 'Pillow', 'Liner'],
  Tents: ['Tent', 'Tarp', 'Bivy', 'Hammock', 'Footprint'],
  Lighting: ['Headlamp', 'Lantern', 'String lights', 'Torch', 'Bike light'],
  Bottles: ['Bottle', 'Flask', 'Filter bottle', 'Tumbler', 'Hydration bladder'],
}
const LINES = [
  'Ridgeline',
  'Alpenglow',
  'Basecamp',
  'Tidewater',
  'Switchback',
  'Northfork',
  'Cirrus',
  'Talus',
  'Kestrel',
]
const ADJECTIVES = ['Ultralight', 'Packable', 'Insulated', 'Waterproof', 'Recycled', 'Rugged', 'Compact', 'Classic']
const COLOURS = ['Moss', 'Slate', 'Ember', 'Glacier', 'Sand', 'Ink', 'Rust', 'Fern', 'Chalk']
const BRANDS = ['Fieldhouse', 'Kettle & Pine', 'Northfork Co.', 'Talus Supply', 'Héritage Outdoor', 'Søren Gear']
const FEATURES = [
  'taped seams',
  'a recycled ripstop shell',
  'YKK zips',
  'a lifetime repair guarantee',
  'reflective trim',
  'a stowable hood',
  'Bluesign-approved fabric',
  'a padded laptop sleeve',
  'PFC-free water repellency',
  'a fully adjustable harness',
]

export interface Product {
  id: number
  name: string
  brand: string
  category: Category
  colour: string
  price: number
  compareAt: number | null
  rating: number
  reviewCount: number
  stock: number
  image: number
  gallery: number[]
  description: string
  tags: string[]
  addedAt: number
}

const DAY = 86_400_000
const NOW = new Date('2026-12-10T10:00:00Z').getTime()
const PRODUCT_COUNT = 6000
const IMAGE_COUNT = 12

function describe(name: string, category: Category) {
  const a = pick(FEATURES)
  const b = pick(FEATURES)
  return `The ${name} is our take on the everyday ${category.toLowerCase()} essential, with ${a} and ${b}. Designed in Bergen, tested on the Kungsleden and backed for life.`
}

export const products: Product[] = Array.from({ length: PRODUCT_COUNT }, (_, i) => {
  const category = pick(CATEGORIES)
  const name = `${pick(LINES)} ${pick(ADJECTIVES)} ${pick(NOUNS[category])}`
  const price = between(12, 480) + 0.95
  const image = between(1, IMAGE_COUNT + 1)
  return {
    id: i + 1,
    name,
    brand: pick(BRANDS),
    category,
    colour: pick(COLOURS),
    price,
    compareAt: rand() < 0.18 ? Math.round(price * 1.3) + 0.95 : null,
    rating: Math.round((3.2 + rand() * 1.8) * 10) / 10,
    reviewCount: between(0, 900),
    stock: rand() < 0.08 ? 0 : between(1, 60),
    image,
    gallery: [image, ((image + 2) % IMAGE_COUNT) + 1, ((image + 5) % IMAGE_COUNT) + 1, ((image + 8) % IMAGE_COUNT) + 1],
    description: describe(name, category),
    tags: [category.toLowerCase(), pick(ADJECTIVES).toLowerCase(), pick(COLOURS).toLowerCase()],
    addedAt: NOW - between(0, 400) * DAY,
  }
})

export const productById = (id: number) => products.find((p) => p.id === id)

export const imageURL = (image: number) => `/images/product-${image}.png`

export interface Review {
  id: number
  author: string
  rating: number
  title: string
  body: string
  at: number
}

const REVIEWERS = ['Ingrid S.', 'Kofi A.', 'Mateo R.', 'Priya N.', 'Yuki T.', 'Hannah W.', 'Diego L.', 'Esi M.']
const REVIEW_TITLES = [
  'Exactly as described',
  'Survived a week in the Lakes',
  'Great, but runs small',
  'Worth every penny',
]
const REVIEW_BODIES = [
  'Took it across the Cuillin ridge in sideways rain and stayed dry. The fit is generous enough to layer underneath.',
  'Solid build quality. The zips are a little stiff out of the box but loosened up after a couple of trips.',
  'I sized up on the advice of other reviews and it was the right call. Packs down smaller than I expected.',
  'Second one I have bought. The first lasted six seasons before I wore through the base.',
]

export function reviewsFor(product: Product): Review[] {
  const local = mulberry32(product.id)
  return Array.from({ length: 6 }, (_, i) => ({
    id: product.id * 100 + i,
    author: REVIEWERS[Math.floor(local() * REVIEWERS.length)]!,
    rating: Math.max(1, Math.min(5, Math.round(product.rating + (local() - 0.5) * 2))),
    title: REVIEW_TITLES[Math.floor(local() * REVIEW_TITLES.length)]!,
    body: REVIEW_BODIES[Math.floor(local() * REVIEW_BODIES.length)]!,
    at: NOW - Math.floor(local() * 300) * DAY,
  }))
}

export type OrderStatus = 'Processing' | 'Shipped' | 'Delivered' | 'Returned'

export interface Order {
  id: string
  placedAt: number
  status: OrderStatus
  lines: { productId: number; quantity: number; price: number }[]
  shipping: number
  total: number
}

const STATUSES: OrderStatus[] = ['Delivered', 'Delivered', 'Delivered', 'Shipped', 'Returned']

export const pastOrders: Order[] = Array.from({ length: 18 }, (_, i) => {
  const lines = Array.from({ length: between(1, 4) }, () => {
    const product = pick(products)
    return { productId: product.id, quantity: between(1, 3), price: product.price }
  })
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
  const shipping = subtotal > 75 ? 0 : 6.95
  return {
    id: `FH-${(204_811 - i * 37).toString()}`,
    placedAt: NOW - (i * 19 + between(0, 9)) * DAY,
    status: i === 0 ? 'Processing' : pick(STATUSES),
    lines,
    shipping,
    total: subtotal + shipping,
  }
})
