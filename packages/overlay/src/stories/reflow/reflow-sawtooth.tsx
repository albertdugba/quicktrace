/** @jsxImportSource preact */

// Enough write/read pairs to show the pattern; the count says how many there really were.
const MAX_DRAWN_CYCLES = 8
const BATCHED_GROUP_SIZE = 4

const repeat = (count: number, className: string) =>
  Array.from({ length: count }, (_, index) => <i class={className} key={index} />)

/** Each write followed by a read that forces layout, next to the same work batched. */
export function ReflowSawtooth({ reads }: { reads: number }) {
  const cycles = Math.min(MAX_DRAWN_CYCLES, reads)

  return (
    <>
      <div
        class="qt-saw"
        role="img"
        aria-label="Now each write is followed by a read that forces layout; batched, all reads come first"
      >
        <div class="row">
          <span class="row-label">Now</span>
          <div class="cells">
            {Array.from({ length: cycles }, (_, index) => (
              <span class="pair" key={index} style={{ animationDelay: `${index * 60}ms` }}>
                <i class="w" />
                <i class="l" />
              </span>
            ))}
            <span class="more num">{reads.toLocaleString('en-US')} layouts</span>
          </div>
        </div>

        <div class="row">
          <span class="row-label">Batched</span>
          <div class="cells">
            <span class="group">{repeat(BATCHED_GROUP_SIZE, 'r')}</span>
            <span class="group">{repeat(BATCHED_GROUP_SIZE, 'w')}</span>
            <span class="more num">1 layout</span>
          </div>
        </div>
      </div>

      <div class="qt-saw-legend">
        <span>
          <i class="w" /> style write
        </span>
        <span>
          <i class="l" /> read that forces layout
        </span>
        <span>
          <i class="r" /> read
        </span>
      </div>
    </>
  )
}
