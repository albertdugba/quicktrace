/** @jsxImportSource preact */

export type Mood = 'idle' | 'scanning' | 'alert' | 'severe' | 'inspecting' | 'celebrating' | 'sleeping'
export type Light = 'good' | 'warn' | 'poor'

interface MascotProps {
  mood: Mood
  light: Light
  size: number
}

/** A five-point star centred on (x, y), for the sheriff's badge. */
const star = (x: number, y: number, outer: number, inner: number) => {
  const points = Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? outer : inner
    const angle = (Math.PI / 5) * index - Math.PI / 2
    return `${(x + radius * Math.cos(angle)).toFixed(2)} ${(y + radius * Math.sin(angle)).toFixed(2)}`
  })
  return `M${points.join(' L')} Z`
}

const BADGE = star(62, 29, 7.5, 3.4)

/** One eye: white, a pupil that glances, and a lid that blinks from the top. */
function Eye({ x }: { x: number }) {
  return (
    <>
      <circle class="qt-tr-sclera" cx={x} cy="61" r="7.2" />
      <g class="qt-tr-look">
        <circle class="qt-tr-pupil" cx={x + 1} cy="61.6" r="3.8" />
        <circle class="qt-tr-glint" cx={x + 2.4} cy="59.6" r="1.3" />
      </g>
      <rect class="qt-tr-lid" x={x - 7.6} y="53.4" width="15.2" height="15.2" rx="7.6" />
    </>
  )
}

/**
 * The Tracer: Quicktrace's mascot, the page's sheriff. A round head under a
 * wide-brimmed hat with a star on it, and a dotted trace behind. Drawn in SVG
 * so every mood is code, not an image:
 *
 * - the star and the trace are the status light (teal clear, amber needs work,
 *   red poor), from the panel's own colour tokens, so it follows light/dark;
 * - idle: breathes, blinks, glances around;   scanning: darting eyes, running trace;
 * - alert: a hop and a "!";                    severe: a jitter;
 * - inspecting: the eyes narrow in;            celebrating: happy eyes, sparkles;
 * - sleeping: eyes closed, slow breathing, z's.
 *
 * Motion lives in theme.ts (`.qt-tracer`), driven by the mood and light classes.
 */
export function Mascot({ mood, light, size }: MascotProps) {
  return (
    <span
      class={`qt-mascot-art qt-tracer mood-${mood} light-${light}`}
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
        {/* The trace: where it has been. */}
        <g class="qt-tr-trail">
          <path class="qt-tr-dash" d="M5 76 H28" />
          <circle cx="5" cy="76" r="3.2" />
        </g>
        <g class="qt-body">
          <path
            class="qt-tr-shell"
            d="M35 63 C35 49 46 41 62 41 C78 41 89 49 89 63 C89 78 78 87 62 87 C46 87 35 78 35 63 Z"
          />
          <path
            class="qt-tr-stache"
            d="M48 75 C52 70.5 58 70 62 73 C66 70 72 70.5 76 75 C71 77.5 66 77 62 75.4 C58 77 53 77.5 48 75 Z"
          />
          <g class="qt-tr-eye">
            <Eye x={52} />
            <Eye x={72} />
          </g>
          {/* Closed (asleep) and happy (celebrating) eyes. */}
          <path class="qt-tr-closed" d="M45.5 62 q6.5 5 13 0 M65.5 62 q6.5 5 13 0" />
          <path class="qt-tr-happy" d="M46.5 64 L52 58.5 L57.5 64 M66.5 64 L72 58.5 L77.5 64" />
          <g class="qt-tr-hat">
            <path
              class="qt-tr-crown"
              d="M41 46 C40 32 44 17 52 15 C56 14 58 19.5 62 19.5 C66 19.5 68 14 72 15 C80 17 84 32 83 46 Z"
            />
            <path class="qt-tr-band" d="M41.2 38.5 C54 41 70 41 82.8 38.5 L83 44 C70 46.5 54 46.5 41 44 Z" />
            <path
              class="qt-tr-brim"
              d="M23 38 C30 46 44 48.5 62 48.5 C80 48.5 94 46 101 38 C100 46 90 53.5 62 53.5 C34 53.5 24 46 23 38 Z"
            />
            <path class="qt-tr-badge" d={BADGE} />
          </g>
        </g>
        <Effects />
      </svg>
    </span>
  )
}

/** A four-point sparkle centred on (x, y). */
const sparkle = (x: number, y: number, radius: number) =>
  `M${x} ${y - radius} Q${x + radius * 0.18} ${y - radius * 0.18} ${x + radius} ${y} Q${x + radius * 0.18} ${y + radius * 0.18} ${x} ${y + radius} Q${x - radius * 0.18} ${y + radius * 0.18} ${x - radius} ${y} Q${x - radius * 0.18} ${y - radius * 0.18} ${x} ${y - radius} Z`

function Effects() {
  return (
    <>
      {/* "!": something needs a look */}
      <g class="qt-fx qt-fx-alert">
        <circle cx="93" cy="16" r="8.5" />
        <path d="M93 11.2 v5.8" />
        <circle class="dot" cx="93" cy="20.6" r="1.4" />
      </g>
      {/* Sparkles: the page came up clean */}
      {(
        [
          [16, 24, 7, '0ms'],
          [92, 22, 5.5, '180ms'],
          [96, 70, 4.5, '360ms'],
          [32, 9, 4, '90ms'],
        ] as const
      ).map(([x, y, radius, delay]) => (
        <path class="qt-fx qt-fx-sparkle" style={{ animationDelay: delay }} d={sparkle(x, y, radius)} />
      ))}
      {/* z z z: nothing has happened for a while */}
      <g class="qt-fx qt-fx-zzz">
        <text x="88" y="30">
          z
        </text>
        <text x="94" y="19">
          z
        </text>
        <text x="100" y="7">
          z
        </text>
      </g>
    </>
  )
}
