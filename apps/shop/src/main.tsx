import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Link, RouterProvider, useLocation } from 'react-router'
import { Layout } from './components/Layout'
import { CartProvider } from './lib/cart'
import { OrdersProvider } from './lib/orders'
import { Cart } from './pages/Cart'
import { Catalogue } from './pages/Catalogue'
import { Checkout } from './pages/Checkout'
import { Home } from './pages/Home'
import { Orders } from './pages/Orders'
import { ProductDetail } from './pages/ProductDetail'
import './styles.css'

function NotFound() {
  return (
    <p className="empty">
      Page not found. <Link to="/">Back to the shop</Link>
    </p>
  )
}

/** The header's category links change only the query string: start the catalogue afresh for each. */
function CatalogueRoute() {
  const { search } = useLocation()
  return <Catalogue key={search} />
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'shop', element: <CatalogueRoute /> },
      { path: 'product/:id', element: <ProductDetail /> },
      { path: 'cart', element: <Cart /> },
      { path: 'checkout', element: <Checkout /> },
      { path: 'orders', element: <Orders /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <OrdersProvider>
      <CartProvider>
        <RouterProvider router={router} />
      </CartProvider>
    </OrdersProvider>
  </StrictMode>,
)
