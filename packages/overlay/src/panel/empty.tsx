/** @jsxImportSource preact */
import { Mascot } from '../mascot'

export function Empty({ route }: { route: string }) {
  return (
    <div class="qt-empty">
      <Mascot mood="idle" light="good" size={56} />
      <div class="t">All clear{route === 'all' ? '' : ` on ${route}`}</div>
      <p>Keep using the page. Anything slow will show up here.</p>
    </div>
  )
}
