const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const BASE64_VALUE = new Int8Array(128).fill(-1)
for (let index = 0; index < BASE64_ALPHABET.length; index++) BASE64_VALUE[BASE64_ALPHABET.charCodeAt(index)] = index

const COMMA = 44 // separates segments within a line
const SEMICOLON = 59 // separates generated lines
// Each base64 digit carries 5 value bits; the 6th says another digit follows.
const VALUE_BITS = 31
const CONTINUATION_BIT = 32
const BITS_PER_DIGIT = 5
// A segment with a source has at least 4 fields; a 5th names the symbol.
const FIELDS_WITH_SOURCE = 4
const FIELDS_WITH_NAME = 5

export type Segment = [generatedColumn: number, source: number, line: number, column: number, name: number]

/**
 * Decodes mappings up to a generated line and returns that line's segments.
 * One pass with no per-segment allocations beyond the result: mappings can be megabytes.
 */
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
    if (fields.length >= FIELDS_WITH_SOURCE) {
      const hasName = fields.length >= FIELDS_WITH_NAME
      source += fields[1]!
      originalLine += fields[2]!
      originalColumn += fields[3]!
      if (hasName) name += fields[4]!
      if (line === targetLine)
        segments.push([generatedColumn, source, originalLine, originalColumn, hasName ? name : -1])
    }
    fields = []
  }

  for (let index = 0; index < mappings.length; index++) {
    const character = mappings.charCodeAt(index)

    if (character === COMMA) {
      endSegment()
      continue
    }

    if (character === SEMICOLON) {
      endSegment()
      if (line === targetLine) return segments
      line++
      generatedColumn = 0
      segments = []
      continue
    }

    const digit = BASE64_VALUE[character]!
    value += (digit & VALUE_BITS) << shift
    if (digit & CONTINUATION_BIT) {
      shift += BITS_PER_DIGIT
      continue
    }

    // The lowest bit is the sign.
    fields.push(value & 1 ? -(value >>> 1) : value >>> 1)
    value = 0
    shift = 0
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
