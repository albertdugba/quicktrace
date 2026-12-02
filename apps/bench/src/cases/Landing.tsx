import { useEffect, useState } from 'react'
import { FIXED } from '../fixed'

/** Bug: the main content waits 3s (a simulated slow request) before it renders. */
export function Landing() {
  const [ready, setReady] = useState(FIXED)
  useEffect(() => {
    if (ready) return
    const t = setTimeout(() => setReady(true), 3000) // @bug
    return () => clearTimeout(t)
  }, [ready])
  if (!ready)
    return (
      <main>
        <div className="skeleton" />
      </main>
    )
  return (
    <main>
      <h1 className="huge">Ship faster with fewer regressions in every release</h1> {/* @bug */}
      <p>Everything you need to measure, diagnose and fix performance problems before your users notice them.</p>
    </main>
  )
}
