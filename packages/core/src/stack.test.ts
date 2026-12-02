import { describe, expect, it } from 'vitest'
import { libraryOf } from './sourcemap'
import { firstAppFrame, parseStack } from './stack'

const STACK = `Error
    at time (http://localhost:5173/node_modules/.vite/deps/@quicktrace_core.js?v=1:10:5)
    at HTMLElement.get [as offsetWidth] (http://localhost:5173/@fs/x/quicktrace/packages/core/src/collectors/reflow.ts:90:20)
    at resizeBoxes (http://localhost:5173/src/App.tsx?t=17:55:40)
    at executeDispatch (http://localhost:5173/node_modules/.vite/deps/react-dom_client.js?v=abc:100:3)
    at http://localhost:5173/src/main.tsx:4:1`

describe('parseStack', () => {
  it('parses named and anonymous V8 frames', () => {
    const frames = parseStack(STACK)
    expect(frames).toHaveLength(5)
    expect(frames[2]).toEqual({
      functionName: 'resizeBoxes',
      url: 'http://localhost:5173/src/App.tsx?t=17',
      line: 55,
      column: 40,
    })
    expect(frames[4]!.functionName).toBe('')
  })

  it('finds the first app frame, skipping Quicktrace and dependencies', () => {
    expect(firstAppFrame(parseStack(STACK))?.functionName).toBe('resizeBoxes')
  })
})

describe('libraryOf', () => {
  it('names dependency bundles', () => {
    expect(libraryOf('http://x/node_modules/.vite/deps/react-dom_client.js?v=1')).toBe('react-dom')
    expect(libraryOf('http://x/node_modules/.vite/deps/preact.js')).toBe('preact')
    expect(libraryOf('http://x/node_modules/@tanstack/router/dist/index.js')).toBe('@tanstack/router')
    expect(libraryOf('http://x/src/App.tsx')).toBeUndefined()
  })
})
