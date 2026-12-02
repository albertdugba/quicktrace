import { FIXED } from '../fixed'

/** Bug: a 2.9MB uncompressed hero image. */
export function Hero() {
  return (
    <main>
      <img src={FIXED ? '/hero-small.png' : '/hero-noise.png'} width={1200} height={800} alt="Hero" /> {/* @bug */}
    </main>
  )
}
