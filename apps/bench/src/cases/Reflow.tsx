import { useRef } from 'react'
import { FIXED } from '../fixed'

const WORDS = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor'.split(' ')

/** Bug: equalizing card heights by writing then reading layout in one loop. */
export function Reflow() {
  const grid = useRef<HTMLDivElement>(null)

  const equalize = () => {
    const boxes = [...grid.current!.children] as HTMLElement[]
    if (FIXED) {
      boxes.forEach((b) => (b.style.height = ''))
      const tallest = Math.max(...boxes.map((b) => b.offsetHeight))
      boxes.forEach((b) => (b.style.height = `${tallest}px`))
      return
    }
    let tallest = 0
    for (const box of boxes) {
      box.style.height = ''
      tallest = Math.max(tallest, box.offsetHeight) // @bug
      box.style.height = `${tallest}px`
    }
  }

  return (
    <main>
      <button onClick={equalize}>Equalize heights</button>
      <div className="boxes" ref={grid}>
        {Array.from({ length: 900 }, (_, i) => (
          <div key={i} className="box">
            {WORDS.slice(0, 3 + (i % 9)).join(' ')} #{i}
          </div>
        ))}
      </div>
    </main>
  )
}
