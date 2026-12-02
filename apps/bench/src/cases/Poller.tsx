import { useEffect, useState } from 'react'
import { FIXED } from '../fixed'

const FEED = 'id,name,price\n'.repeat(4000)

function parseFeed(raw: string): number {
  // @bug (function)
  let checksum = 0
  for (let i = 0; i < 30_000_000; i++) checksum = (checksum + raw.charCodeAt(i % raw.length) * i) % 1_000_003 // @bug
  return checksum
}

/** Bug: a background poll re-parses a feed synchronously every second, blocking the main thread. */
export function Poller() {
  const [sum, setSum] = useState(0)
  useEffect(() => {
    if (FIXED) {
      setSum(FEED.length)
      return
    }
    const t = setInterval(() => setSum(parseFeed(FEED)), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <main>
      <h2>Live feed</h2>
      <p>Checksum: {sum}</p>
    </main>
  )
}
