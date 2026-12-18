/** @jsxImportSource preact */
import { formatValue, type Issue } from '@quicktrace/core'
import { numeric } from './measure'
import { Steps } from './primitives'

interface ImageSizes {
  naturalWidth: number
  naturalHeight: number
  shownWidth: number
  shownHeight: number
  pixelRatio: number
}

/** `2400×1600` → `[2400, 1600]`. */
const parseSize = (value: unknown) =>
  String(value ?? '0×0')
    .split('×')
    .map(Number) as [number, number]

function imageSizes(issue: Issue): ImageSizes {
  const [naturalWidth, naturalHeight] = parseSize(issue.details.naturalSize)
  const [shownWidth, shownHeight] = parseSize(issue.details.displayedSize)
  const pixelRatio = numeric(issue, 'devicePixelRatio') || 1

  return { naturalWidth, naturalHeight, shownWidth, shownHeight, pixelRatio }
}

/** The downloaded image as a frame, with the part the screen shows drawn inside it to scale. */
function PixelsDiagram({ sizes }: { sizes: ImageSizes }) {
  const { naturalWidth, naturalHeight, shownWidth, shownHeight, pixelRatio } = sizes
  const frameWidth = 100
  const frameHeight = (naturalHeight / naturalWidth) * 100
  const shownFrameWidth = ((shownWidth * pixelRatio) / naturalWidth) * frameWidth
  const shownFrameHeight = ((shownHeight * pixelRatio) / naturalHeight) * frameHeight

  return (
    <div class="qt-pixels">
      <svg
        viewBox={`0 0 ${frameWidth} ${frameHeight}`}
        preserveAspectRatio="xMinYMin meet"
        role="img"
        aria-label={`Downloaded ${naturalWidth}×${naturalHeight}, shown at ${shownWidth}×${shownHeight}`}
      >
        <rect class="natural" x="0.5" y="0.5" width={frameWidth - 1} height={frameHeight - 1} rx="1.5" />
        <rect
          class="shown"
          x="0.5"
          y="0.5"
          width={Math.max(1.5, shownFrameWidth)}
          height={Math.max(1.5, shownFrameHeight)}
          rx="1"
        />
      </svg>

      <div class="qt-pixels-legend">
        <span>
          <i class="natural" /> Downloaded{' '}
          <b class="num">
            {naturalWidth}×{naturalHeight}
          </b>
        </span>
        <span>
          <i class="shown" /> Shown{' '}
          <b class="num">
            {shownWidth}×{shownHeight}
          </b>
          {pixelRatio > 1 ? ` @${pixelRatio}×` : ''}
        </span>
      </div>
    </div>
  )
}

export function OversizedStory({ issue }: { issue: Issue }) {
  const sizes = imageSizes(issue)
  if (!sizes.naturalWidth || !sizes.shownWidth) return null

  const megapixels = ((sizes.naturalWidth * sizes.naturalHeight) / 1e6).toFixed(1)
  const bytes = numeric(issue, 'bytes')
  const wastedPercent = Math.round(Math.max(0, 1 - 1 / issue.value) * 100)
  const suggestedWidth = numeric(issue, 'suggestedWidth') || sizes.shownWidth

  return (
    <>
      <PixelsDiagram sizes={sizes} />
      <Steps
        steps={[
          {
            text: `The browser downloaded and decoded ${megapixels} million pixels${bytes ? ` (${formatValue(bytes, 'bytes')})` : ''}`,
          },
          {
            text: (
              <>
                It displayed them in a {sizes.shownWidth}×{sizes.shownHeight} box:{' '}
                <strong>{wastedPercent}% were thrown away</strong>
              </>
            ),
            tone: 'bad',
          },
          { text: `A ${suggestedWidth}px-wide version looks identical` },
        ]}
      />
    </>
  )
}
