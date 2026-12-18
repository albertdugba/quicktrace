import { useEffect, useRef, useState } from 'preact/hooks'

const CELEBRATE_MS = 2600

/** True for a moment when the page you're on goes from having issues to none (fixed, ignored or cleared). */
export function useCelebration(route: string, issueCount: number): boolean {
  const [isCelebrating, setCelebrating] = useState(false)
  const previous = useRef({ route, issueCount })

  useEffect(() => {
    const before = previous.current

    previous.current = { route, issueCount }
    if (before.route !== route || before.issueCount === 0 || issueCount > 0) return

    setCelebrating(true)
    const timer = setTimeout(() => setCelebrating(false), CELEBRATE_MS)

    return () => clearTimeout(timer)
  }, [route, issueCount])

  return isCelebrating
}
