import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { productById } from './data'
import { goesWellWith } from './recommend'

export interface CartLine {
  productId: number
  quantity: number
}

export interface CartTotals {
  items: number
  subtotal: number
  savings: number
  shipping: number
  total: number
}

interface CartState {
  lines: CartLine[]
  totals: CartTotals
  suggestions: number[]
  quantityOf: (productId: number) => number
  addItem: (productId: number, quantity?: number) => void
  setQuantity: (productId: number, quantity: number) => void
  removeItem: (productId: number) => void
  clear: () => void
}

export const FREE_SHIPPING_OVER = 75
const STORAGE_KEY = 'fieldhouse-cart'

export function totalsOf(lines: CartLine[]): CartTotals {
  let items = 0
  let subtotal = 0
  let savings = 0
  for (const line of lines) {
    const product = productById(line.productId)
    if (!product) continue
    items += line.quantity
    subtotal += product.price * line.quantity
    if (product.compareAt) savings += (product.compareAt - product.price) * line.quantity
  }
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_OVER ? 0 : 6.95
  return { items, subtotal, savings, shipping, total: subtotal + shipping }
}

function loadLines(): CartLine[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

const CartContext = createContext<CartState | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(loadLines)
  const [suggestions, setSuggestions] = useState<number[]>([])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
    } catch {
      // private mode: the cart just won't survive a reload
    }
  }, [lines])

  const update = (next: CartLine[]) => {
    setLines(next)
    // Keep the mini-cart's "goes well with" row in step with the basket.
    setSuggestions(goesWellWith(next.map((line) => line.productId)).map((p) => p.id)) // @bug
  }

  const addItem = (productId: number, quantity = 1) => {
    const existing = lines.find((line) => line.productId === productId)
    update(
      existing
        ? lines.map((line) => (line.productId === productId ? { ...line, quantity: line.quantity + quantity } : line))
        : [...lines, { productId, quantity }],
    )
  }

  const setQuantity = (productId: number, quantity: number) =>
    update(
      quantity <= 0
        ? lines.filter((line) => line.productId !== productId)
        : lines.map((line) => (line.productId === productId ? { ...line, quantity } : line)),
    )

  return (
    <CartContext.Provider
      value={{
        lines,
        totals: totalsOf(lines),
        suggestions,
        quantityOf: (productId) => lines.find((line) => line.productId === productId)?.quantity ?? 0,
        addItem,
        setQuantity,
        removeItem: (productId) => setQuantity(productId, 0),
        clear: () => update([]),
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)!
}
