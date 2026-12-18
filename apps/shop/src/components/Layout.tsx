import { Mountain, Package, Search, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useNavigate } from 'react-router'
import { useCart } from '../lib/cart'
import { MiniCart } from './MiniCart'

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop all' },
  { to: '/shop?category=Jackets', label: 'Jackets' },
  { to: '/shop?category=Packs', label: 'Packs' },
  { to: '/shop?category=Tents', label: 'Tents' },
]

function HeaderSearch() {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  return (
    <form
      className="header-search"
      onSubmit={(event) => {
        event.preventDefault()
        navigate(`/shop?q=${encodeURIComponent(text)}`)
      }}
    >
      <Search size={15} strokeWidth={1.8} />
      <input placeholder="Search gear" value={text} onChange={(event) => setText(event.target.value)} />
    </form>
  )
}

export function Layout() {
  const { totals } = useCart()
  const [isCartOpen, setCartOpen] = useState(false)

  return (
    <div className="shell">
      <header className="header">
        <Link to="/" className="brand">
          <Mountain size={20} strokeWidth={2} />
          Fieldhouse
        </Link>
        <nav className="nav">
          {NAV.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} className="nav-link">
              {label}
            </NavLink>
          ))}
        </nav>
        <HeaderSearch />
        <Link to="/orders" className="icon-link" aria-label="Your orders">
          <Package size={18} strokeWidth={1.8} />
        </Link>
        <button className="cart-button" onClick={() => setCartOpen(!isCartOpen)} aria-label="Open cart">
          <ShoppingBag size={18} strokeWidth={1.8} />
          {totals.items > 0 && <span className="cart-count">{totals.items}</span>}
        </button>
      </header>
      {isCartOpen && <MiniCart onClose={() => setCartOpen(false)} />}
      <main className="main">
        <Outlet />
      </main>
      <ScrollRestoration />
      <footer className="footer">
        <span>© 2026 Fieldhouse Outdoor Goods</span>
        <span>Free returns within 60 days · Lifetime repairs</span>
      </footer>
    </div>
  )
}
