import { setTheme as setQuicktraceTheme } from 'quicktrace'
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react'
import { messages } from './data'

/* ───────────── Theme ───────────── */

export type ThemeChoice = 'light' | 'dark' | 'system'
interface ThemeState {
  choice: ThemeChoice
  resolved: 'light' | 'dark'
  setChoice: (c: ThemeChoice) => void
  toggle: () => void
}
const ThemeContext = createContext<ThemeState | null>(null)

function systemTheme(): 'light' | 'dark' {
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoiceState] = useState<ThemeChoice>(() => {
    try {
      return (localStorage.getItem('relay-theme') as ThemeChoice) || 'light'
    } catch {
      return 'light'
    }
  })
  const resolved = choice === 'system' ? systemTheme() : choice

  useEffect(() => {
    document.documentElement.dataset.theme = resolved
    setQuicktraceTheme(resolved) // the Quicktrace panel follows the app
  }, [resolved])

  const setChoice = useCallback((c: ThemeChoice) => {
    setChoiceState(c)
    try {
      localStorage.setItem('relay-theme', c)
    } catch {
      // private mode: theme just won't persist
    }
  }, [])
  const toggle = useCallback(() => setChoice(resolved === 'dark' ? 'light' : 'dark'), [resolved, setChoice])

  return <ThemeContext.Provider value={{ choice, resolved, setChoice, toggle }}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  return useContext(ThemeContext)!
}

/* ───────────── App state ─────────────
 * Deliberately written the way many real apps are: one big context whose value
 * is a new object on every render, plus a clock that ticks every second. Every
 * consumer re-renders once a second, whether it uses the clock or not.
 */

export interface Notification {
  id: number
  title: string
  body: string
  read: boolean
}

interface AppState {
  now: Date
  user: { name: string; email: string; role: string }
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  unreadMessages: number
  markMessageRead: (id: number) => void
  notifications: Notification[]
  markAllNotificationsRead: () => void
  paletteOpen: boolean
  setPaletteOpen: (open: boolean) => void
}

const AppContext = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [now, setNow] = useState(() => new Date())
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [readIds, setReadIds] = useState<Set<number>>(() => new Set())
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([
    { id: 1, title: 'Deal won', body: 'Northwind Labs signed the Annual licence ($84k).', read: false },
    { id: 2, title: 'Mentioned you', body: 'Felix: “can you take the Brightpath call?”', read: false },
    { id: 3, title: 'Report ready', body: 'Q4 pipeline report finished exporting.', read: true },
  ])

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const unreadMessages = messages.filter((m) => m.unread && !readIds.has(m.id)).length

  return (
    <AppContext.Provider
      value={{
        now,
        user: { name: 'Ada Mensah', email: 'ada@relay.dev', role: 'Sales lead' },
        sidebarCollapsed,
        toggleSidebar: () => setSidebarCollapsed((c) => !c),
        unreadMessages,
        markMessageRead: (id) => setReadIds((s) => new Set(s).add(id)),
        notifications,
        markAllNotificationsRead: () => setNotifications((n) => n.map((x) => ({ ...x, read: true }))),
        paletteOpen,
        setPaletteOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  return useContext(AppContext)!
}

/* ───────────── Toasts ───────────── */

interface Toast {
  id: number
  text: string
}
const ToastContext = createContext<(text: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((text: string) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts" role="status">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
