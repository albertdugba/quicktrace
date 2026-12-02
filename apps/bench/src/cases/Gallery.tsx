import { FIXED } from '../fixed'

/** Bug: a 2400×1600 photo shown at 240×160. */
export function Gallery() {
  return (
    <main>
      <h2>Gallery</h2>
      <img src={FIXED ? '/photo-240.png' : '/photo-2400.png'} width={240} height={160} alt="Gradient" /> {/* @bug */}
    </main>
  )
}
