import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Checkout } from './cases/Checkout'
import { Clean } from './cases/Clean'
import { Dashboard } from './cases/Dashboard'
import { Gallery } from './cases/Gallery'
import { Hero } from './cases/Hero'
import { Landing } from './cases/Landing'
import { News } from './cases/News'
import { Poller } from './cases/Poller'
import { Reflow } from './cases/Reflow'
import { Search } from './cases/Search'
import { Ticker } from './cases/Ticker'
import './style.css'

const CASES = {
  reflow: Reflow,
  checkout: Checkout,
  search: Search,
  dashboard: Dashboard,
  ticker: Ticker,
  news: News,
  gallery: Gallery,
  hero: Hero,
  landing: Landing,
  poller: Poller,
  clean: Clean,
  blocking: Clean,
}

const id = (new URLSearchParams(location.search).get('case') ?? 'clean') as keyof typeof CASES
const Case = CASES[id] ?? Clean

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Case />
  </StrictMode>,
)
