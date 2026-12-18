import type MagicString from 'magic-string'

export const SOURCE_ATTR = 'data-qt-src'
export const COMPONENT_ATTR = 'data-qt-comp'

export type Annotated = { code: string; map: ReturnType<MagicString['generateMap']> }

interface SourceAttributesOptions {
  file: string
  line: number
  column: number
  component?: string
}

/** ` data-qt-src="file:line:col"`, plus the component when known. */
export function sourceAttributes({ file, line, column, component }: SourceAttributesOptions): string {
  const source = ` ${SOURCE_ATTR}="${file}:${line}:${column}"`
  return component ? `${source} ${COMPONENT_ATTR}="${component}"` : source
}

/** The edited code with a hi-res map back to `sourceId`. */
export function finish(edits: MagicString, sourceId: string): Annotated {
  return {
    code: edits.toString(),
    map: edits.generateMap({ hires: true, source: sourceId, file: sourceId, includeContent: true }),
  }
}
