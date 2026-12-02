import './style.css'
import { setTheme } from 'quicktrace'
import { mountComponentDemos } from './components/Demos'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

mountComponentDemos($('component-demos'))

// --- Layout thrashing ------------------------------------------------------
const boxes = $('boxes')
for (let i = 0; i < 400; i++) boxes.appendChild(document.createElement('span'))

$('resize-boxes').addEventListener('click', function resizeBoxes() {
  for (const box of boxes.children as HTMLCollectionOf<HTMLElement>) {
    // Read (forces layout) → write (invalidates layout) → repeat.
    const width = box.parentElement!.offsetWidth
    box.style.width = `${(width / 20) * (0.5 + Math.random())}px`
  }
})

// --- Late banner (layout shift) ---------------------------------------------
function insertBanner(text: string) {
  const banner = document.createElement('div')
  banner.className = 'promo'
  banner.textContent = text
  $('app').insertBefore(banner, $('app').firstChild)
}

setTimeout(() => insertBanner('🎉 Spring sale: 20% off everything this week'), 1500)

$('show-promo').addEventListener('click', () => {
  // Inserted after the 500ms "recent input" window, so it counts as unexpected.
  setTimeout(() => insertBanner('📣 One more announcement nobody asked for'), 900)
})

// --- Theme toggle -----------------------------------------------------------
const SUN =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
const MOON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>'

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.dataset.theme = theme
  setTheme(theme) // keep the Quicktrace panel in step with the page
  const toggle = $('theme-toggle')
  toggle.innerHTML = theme === 'dark' ? SUN : MOON
  toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode')
  try {
    localStorage.setItem('playground-theme', theme)
  } catch {}
}

let saved: string | null = null
try {
  saved = localStorage.getItem('playground-theme')
} catch {}
applyTheme(saved === 'dark' ? 'dark' : 'light')
$('theme-toggle').addEventListener('click', () =>
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'),
)
