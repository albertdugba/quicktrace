const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const B64_INDEX = new Int8Array(128).fill(-1)
for (let i = 0; i < B64.length; i++) B64_INDEX[B64.charCodeAt(i)] = i

export type Segment = [generatedColumn: number, source: number, line: number, column: number, name: number]

/** Decodes mappings up to a generated line and returns that line's segments. */
export function segmentsForLine(mappings: string, targetLine: number): Segment[] {
  let line = 0
  let generatedColumn = 0
  let source = 0
  let originalLine = 0
  let originalColumn = 0
  let name = 0
  let segments: Segment[] = []
  let fields: number[] = []
  let value = 0
  let shift = 0

  const endSegment = () => {
    if (!fields.length) return
    generatedColumn += fields[0]!
    if (fields.length >= 4) {
      source += fields[1]!
      originalLine += fields[2]!
      originalColumn += fields[3]!
      if (fields.length >= 5) name += fields[4]!
      if (line === targetLine)
        segments.push([generatedColumn, source, originalLine, originalColumn, fields.length >= 5 ? name : -1])
    }
    fields = []
  }

  for (let index = 0; index < mappings.length; index++) {
    const character = mappings.charCodeAt(index)
    if (character === 44) endSegment()
    else if (character === 59) {
      endSegment()
      if (line === targetLine) return segments
      line++
      generatedColumn = 0
      segments = []
    } else {
      const digit = B64_INDEX[character]!
      value += (digit & 31) << shift
      if (digit & 32) shift += 5
      else {
        fields.push(value & 1 ? -(value >>> 1) : value >>> 1)
        value = 0
        shift = 0
      }
    }
  }
  endSegment()
  return line === targetLine ? segments : []
}

/** Returns the zero-based generated line that contains a character position. */
export function lineOf(lineStarts: number[], position: number): number {
  let low = 0
  let high = lineStarts.length - 1
  while (low < high) {
    const middle = (low + high + 1) >> 1
    if (lineStarts[middle]! <= position) low = middle
    else high = middle - 1
  }
  return low
}
