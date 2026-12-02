import { afterEach, describe, expect, it } from 'vitest'
import { libraryOf, libraryOfSource, toProjectPath } from './sourcemap'

describe('libraryOf', () => {
  it("names Vite's pre-bundled dependencies", () => {
    expect(libraryOf('http://localhost:5173/node_modules/.vite/deps/react-dom_client.js?v=1')).toBe('react-dom')
    expect(libraryOf('http://localhost:5173/node_modules/.vite/deps/@tanstack_react-query.js')).toBe(
      '@tanstack/react-query',
    )
  })

  it('names dependencies served straight from node_modules', () => {
    expect(libraryOf('http://localhost/node_modules/@vue/runtime-core/dist/x.js')).toBe('@vue/runtime-core')
  })

  it('is undefined for app code', () => {
    expect(libraryOf('http://localhost:5173/src/App.tsx')).toBeUndefined()
  })
})

describe('libraryOfSource', () => {
  it("takes the innermost package in pnpm's nested layout", () => {
    const file = 'node_modules/.pnpm/@angular+core@21.0.0/node_modules/@angular/core/fesm2022/core.mjs'
    expect(libraryOfSource(file)).toBe('@angular/core')
  })

  it('is undefined for project files', () => {
    expect(libraryOfSource('src/app/board.component.ts')).toBeUndefined()
  })
})

describe('toProjectPath', () => {
  afterEach(() => {
    globalThis.__QUICKTRACE_CONFIG__ = undefined
  })

  it("strips Vite's /@fs prefix and the project root", () => {
    globalThis.__QUICKTRACE_CONFIG__ = { root: '/Users/me/app' }
    expect(toProjectPath('/@fs/Users/me/app/src/main.ts')).toBe('src/main.ts')
  })

  it('drops leading slashes from root-relative paths', () => {
    expect(toProjectPath('/src/main.ts')).toBe('src/main.ts')
  })
})
