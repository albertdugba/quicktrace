/** @jsxImportSource preact */

export type Mood = 'idle' | 'scanning' | 'alert' | 'severe' | 'inspecting' | 'celebrating' | 'sleeping'
export type Light = 'good' | 'warn' | 'poor'

/**
 * The Tracer: Quicktrace's mascot. A soft blob with one lens-eye and a dotted
 * trace behind it. Drawn in SVG so every mood is code, not an image:
 *
 * - the iris and the trace are the status light (teal clear, amber needs work,
 *   red poor), from the panel's own colour tokens, so it follows light/dark;
 * - idle: breathes, blinks, glances around;   scanning: darting eye, running trace;
 * - alert: a hop and a "!";                    severe: a jitter;
 * - inspecting: the lens zooms in;             celebrating: happy eye, sparkles;
 * - sleeping: eye closed, slow breathing, z's.
 *
 * Motion lives in theme.ts (`.qt-tracer`), driven by the mood and light classes.
 */
export function Mascot({ mood, light, size }: { mood: Mood; light: Light; size: number }) {
  return (
    <span
      class={`qt-mascot-art qt-tracer mood-${mood} light-${light}`}
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
        {/* The trace: where it has been. */}
        <g class="qt-tr-trail">
          <path class="qt-tr-dash" d="M5 76 H30" />
          <circle cx="5" cy="76" r="3.2" />
        </g>
        <g class="qt-body">
          <path
            class="qt-tr-shell"
            d="M28 70 C26 44 42 24 62 24 C82 24 94 40 94 58 C94 76 82 84 62 84 C44 84 29 82 28 70 Z"
          />
          <path class="qt-tr-shine" d="M40 30 C46 27 52 26 58 26" />
          <g class="qt-tr-eye">
            <circle class="qt-tr-sclera" cx="66" cy="50" r="16" />
            <g class="qt-tr-look">
              <circle class="qt-tr-iris" cx="68" cy="51" r="9.5" />
              <circle class="qt-tr-pupil" cx="69.5" cy="52" r="4.6" />
              <circle class="qt-tr-glint" cx="72.6" cy="47.8" r="2" />
            </g>
            <rect class="qt-tr-lid" x="50" y="34" width="32" height="32" rx="16" />
          </g>
          {/* Closed (asleep) and happy (celebrating) eyes. */}
          <path class="qt-tr-closed" d="M52 52 q14 10 28 0" />
          <path class="qt-tr-happy" d="M55 56 L66 45.5 L77 56" />
          <rect class="qt-tr-foot" x="42" y="80" width="9" height="7" rx="3.5" />
          <rect class="qt-tr-foot" x="68" y="80" width="9" height="7" rx="3.5" />
        </g>
        <Effects />
      </svg>
    </span>
  )
}

/** A four-point sparkle centred on (x, y). */
const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z`

function Effects() {
  return (
    <>
      {/* "!": something needs a look */}
      <g class="qt-fx qt-fx-alert">
        <circle cx="88" cy="16" r="9" />
        <path d="M88 11 v6" />
        <circle class="dot" cx="88" cy="20.6" r="1.4" />
      </g>
      {/* Sparkles: the page came up clean */}
      {(
        [
          [16, 24, 7, '0ms'],
          [92, 22, 5.5, '180ms'],
          [96, 70, 4.5, '360ms'],
          [32, 9, 4, '90ms'],
        ] as const
      ).map(([x, y, r, delay]) => (
        <path class="qt-fx qt-fx-sparkle" style={{ animationDelay: delay }} d={sparkle(x, y, r)} />
      ))}
      {/* z z z: nothing has happened for a while */}
      <g class="qt-fx qt-fx-zzz">
        <text x="82" y="30">
          z
        </text>
        <text x="88" y="19">
          z
        </text>
        <text x="95" y="7">
          z
        </text>
      </g>
    </>
  )
}
