import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react'
import { type Order, pastOrders } from './data'

interface OrdersState {
  orders: Order[]
  placeOrder: (order: Order) => void
}

const OrdersContext = createContext<OrdersState | null>(null)

export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>(pastOrders)
  const placeOrder = useCallback((order: Order) => setOrders((list) => [order, ...list]), [])
  const value = useMemo(() => ({ orders, placeOrder }), [orders, placeOrder])
  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
}

export function useOrders() {
  return useContext(OrdersContext)!
}
