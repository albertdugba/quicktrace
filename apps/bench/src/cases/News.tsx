import { useEffect, useState } from 'react'
import { FIXED } from '../fixed'

function Promo() {
  return <div className="promo">Spring sale: 30% off everything</div> // @bug (inserted element)
}

/** Bug: a promo banner is inserted above the articles after load, pushing them down. */
export function News() {
  const [promo, setPromo] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setPromo(true), 900)
    return () => clearTimeout(t)
  }, [])
  return (
    <main>
      <h2>Latest news</h2>
      {FIXED ? <div className="promo-slot">{promo && <Promo />}</div> : promo && <Promo /> /* @bug */}
      {Array.from({ length: 8 }, (_, i) => (
        <article key={i}>
          <h3>Story {i + 1}</h3>
          <p>
            Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et
            dolore magna aliqua.
          </p>
        </article>
      ))}
    </main>
  )
}
