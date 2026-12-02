/** @jsxImportSource preact */
// Dev-only gallery of every mascot mood, rendered with the overlay's own styles.
import { render } from 'preact'
import { type Light, Mascot, type Mood } from '../../../packages/overlay/src/mascot'
import { CSS } from '../../../packages/overlay/src/theme'

const MOODS: Array<[Mood, Light, string]> = [
  ['idle', 'good', 'Idle: nothing to report'],
  ['scanning', 'good', 'Scanning: after a click or route change'],
  ['alert', 'warn', 'Alert: new issues'],
  ['severe', 'poor', 'Severe: something is poor'],
  ['celebrating', 'good', 'Celebrating: page came up clean'],
  ['inspecting', 'good', 'Inspecting: cursor mode'],
  ['sleeping', 'good', 'Sleeping: quiet for a minute'],
]

const host = document.getElementById('gallery')!
const shadow = host.attachShadow({ mode: 'open' })
const style = document.createElement('style')
// The overlay CSS targets :host; scope it to this gallery instead.
style.textContent =
  CSS.replace(
    ':host {',
    ':host { position: static !important; width: auto !important; height: auto !important; pointer-events: auto !important;',
  ) +
  `
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; padding: 24px; }
  .cell { display: flex; flex-direction: column; align-items: center; gap: 18px; padding: 40px 12px 16px; border-radius: 16px; background: var(--ink-1); box-shadow: var(--shadow); }
  .cell p { margin: 0; color: var(--text-2); text-align: center; font-size: 12px; }
  .cell b { color: var(--brass); letter-spacing: .1em; text-transform: uppercase; font-size: 10px; }
`
const root = document.createElement('div')
shadow.append(style, root)

render(
  <div class="grid">
    {MOODS.map(([mood, light, label]) => (
      <div class="cell">
        <Mascot mood={mood} light={light} size={120} />
        <p>
          <b>{mood}</b>
          <br />
          {label}
        </p>
      </div>
    ))}
  </div>,
  root,
)
